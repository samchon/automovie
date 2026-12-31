import { asinBinary64, hypotBinary64 } from "../binary64/binary64Operations";
import { FINEST } from "./FINEST";
import type { IRouteBody } from "./IRouteBody";
import type { IRouteBreach } from "./IRouteBreach";
import type { IRouteGround } from "./IRouteGround";
import type { IRouteLeg } from "./IRouteLeg";
import type { IRoutePiece } from "./IRoutePiece";
import type { IRouteRoom } from "./IRouteRoom";
import type { IRouteStand } from "./IRouteStand";
import { crossRouteBorders } from "./crossRouteBorders";
import { moveRoutePose } from "./moveRoutePose";

/**
 * Prepare the trial of pieces.
 *
 * The ground is read where a contact crosses a border of it, just before and just
 * after, so no crack, ridge or bend on a contact's way is passed over. In between
 * it is read at places half a spacing apart, or half a gap where that is less.
 * Between two readings the body is clear when the distances at both ends exceed
 * the asked one by more than it moves in between. Where they do not, the middle of
 * the way that neither proves is read, until 1/64 of a spacing is left unproven, and
 * then both ends decide.
 *
 * Between two borders the ground is even, a plane or a piece of a height field,
 * whose steepest places lie at its borders. The relief of a graded ground alone
 * bends between them, and is known only at the readings.
 *
 * @reference [hpp-core](https://github.com/humanoid-path-planner/hpp-core): the
 *   continuous-validation margin at both ends of a segment
 * @param rounding Metres by which rounding may break a limit.
 */
export function prepareRouteLegs(
  body: IRouteBody, ground: IRouteGround, room: IRouteRoom, clearance: number, spacing: number, gap: number,
  rounding: number,
): (
  from: IRouteStand,
  piece: IRoutePiece,
  most?: number,
  swift?: boolean,
  floor?: number,
) => IRouteLeg | null {
  const pace: number = gap > 0 ? Math.min(spacing, gap) / 2 : spacing / 2;
  /** Single-entry cache for the repeated starting stand across moves from one node. */
  let cachedFrom: IRouteStand | null = null;
  let cachedRoom: number = 0;
  let cachedFree: number = 0;

  interface IMark {
    readonly share: number;
    readonly stand: IRouteStand;
    readonly room: number;
    readonly free: number;
    /** Whether the contacts stay on the same even grounds until a border. */
    readonly steady: boolean;
  }

  /**
   * @param most Excess to beat, metres. Without it no limit may be
   *   broken, and the way between two readings is proven too.
   * @param swift Both searches leave out readings the last one proves clear: no border
   *   lies before them, the ground is even, and no solid is within the way to them.
   *   The answer stays the same, apart from the least distance, which is then that of
   *   fewer readings. The final measurement takes all readings.
   * @param floor Excess already incurred before this piece; room misses at or below
   *   this floor cannot worsen the path's worst breach and skip measuring opposite solids.
   * @returns Null as soon as the piece cannot qualify.
   */
  return (from, piece, most, swift = true, floor = 0) => {
    const allowed: number = most ?? rounding;
    const travel: number = piece.length + body.girth * Math.abs(piece.turn);
    const bend: number | null = piece.length > 0
      ? piece.turn / piece.length
      : null;
    const count: number = Math.max(1, Math.ceil(travel / pace));
    let least: number = Infinity;
    let breach: IRouteBreach | null = null;
    let bestExcess: number = Math.max(rounding, floor);
    /** Distance beyond the clearance up to which solids are looked for. */
    let sight: number = spacing;

    const crossed: readonly number[] = piece.length === 0 && piece.turn === 0
      ? EMPTY_SHARES
      : crossRouteBorders(
          ground,
          from.pose,
          piece,
          from.feet,
          FINEST * spacing,
        );
    let last: IMark | null = read(0, from, null);
    for (let i: number = 1, k: number = 0; last !== null && i <= count;) {
      while (k < crossed.length && crossed[k]! <= last.share) ++k;
      const border: number = crossed[k] ?? 1;
      if (swift && last.steady)
        while (
          i < count &&
          (i +
          1) / count <= border &&
          travel * ((i +
          1) / count -
          last.share) <= last.free - clearance
        )
          ++i;
      const share: number = Math.min(i / count, border);
      const next: IMark | null = step(last, share);
      if (next === null || most === undefined && !clear(last, next))
        return null;
      last = next;
      if (share === i / count) ++i;
    }
    return last === null ? null : { to: last.stand, room: least, breach };

    function step(before: IMark, share: number): IMark | null {
      return read(
        share,
        body.carry(
          before.stand,
          moveRoutePose(from.pose, piece, share),
          piece.course,
          bend,
        ),
        before,
      );
    }

    /** Read a stand, or null where it breaks a limit by too much. */
    function read(
      share: number,
      stand: IRouteStand,
      before: IMark | null,
    ): IMark | null {
      if (!keep(stand.breach)) return null;
      const steady: boolean = swift && share < 1 && before !== null && stand.feet.every((
        { ground: under },
        i,
      ) =>
        under >= 0 && under === before.stand.feet[i]!.ground && ground.even(under));
      // Both sides of a border are one place for the solids.
      if (
        before !== null &&
        travel * (share - before.share) <= rounding &&
        movedBetween(before.stand, stand, share - before.share) <= rounding
      )
        return { share, stand, room: before.room, free: before.free, steady };
      let distance: number;
      let free: number;
      if (before === null && stand === cachedFrom) {
        distance = cachedRoom;
        free = cachedFree;
      } else {
        const reading = room.read(stand, clearance + sight);
        distance = reading.room;
        free = reading.free;
        if (before === null) {
          cachedFrom = stand;
          cachedRoom = distance;
          cachedFree = free;
        }
      }
      if (swift && free >= clearance + sight) sight *= 2;
      least = Math.min(least, distance);
      if (distance < clearance - rounding) {
        const excess: number = clearance - distance;
        if (excess >= allowed) return null;
        if (excess > bestExcess && !keep(room.miss(stand, clearance)))
          return null;
      }
      return { share, stand, room: distance, free, steady };
    }

    /** The farthest that a point of the body moves over a share of the piece, metres. */
    function movedBetween(
      { up: one, y }: IRouteStand,
      { up: two, y: to }: IRouteStand,
      share: number,
    ): number {
      if (one === two) return travel * share + Math.abs(to - y);
      const lean: number = 2 *
        asinBinary64(Math.min(1, hypotBinary64(one.x - two.x, one.y - two.y, one.z - two.z) / 2));
      return travel * share + Math.abs(to - y) + body.reach * lean;
    }

    function keep(found: IRouteBreach | null): boolean {
      if (found === null || found.excess <= rounding) return true;
      if (found.excess >= allowed) return false;
      if (breach === null || found.excess > breach.excess) {
        breach = found;
        if (found.excess > bestExcess) bestExcess = found.excess;
      }
      return true;
    }

    /**
     * Prove the way between two readings. Each reading proves the way on both sides of it that is
     * as long as its spare room, so the next one is taken in the middle of what lies between them.
     */
    function clear(a: IMark, b: IMark): boolean {
      let ahead: IMark[] | undefined;
      let from: IMark = a;
      for (let to: IMark | undefined = b; to !== undefined; to = ahead?.at(-1)) {
        const moved: number = movedBetween(from.stand, to.stand, to.share - from.share);
        const behind: number = Math.max(0, from.room - clearance);
        const before: number = Math.max(0, to.room - clearance);
        // What two readings leave open lets a solid in by half of it at most. A step of the
        // ground is no longer way to divide.
        if (moved - behind - before <= FINEST * spacing || travel * (to.share - from.share) <= FINEST * spacing) {
          from = to;
          ahead?.pop();
          continue;
        }
        const middle: IMark | null = step(
          from,
          from.share + (to.share - from.share) * (0.5 + (behind - before) / (2 * moved)),
        );
        if (middle === null) return false;
        (ahead ??= [b]).push(middle);
      }
      return true;
    }
  };
}

const EMPTY_SHARES: readonly number[] = [];
