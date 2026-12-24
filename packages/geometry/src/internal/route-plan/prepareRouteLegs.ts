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
 * the asked one by more than it moves in between. Where they do not, the interval
 * is halved until it is 1/64 of a spacing, and then both ends decide.
 *
 * Between two borders the ground is even, a plane or a piece of a height field,
 * whose steepest places lie at its borders. The relief of a graded ground alone
 * bends between them, and is known only at the readings.
 *
 * @reference `humanoid-path-planner/hpp-core@bc815168`, BSD-2-Clause,
 *   `src/continuous-validation/body-pair-collision.cc:70-128`, the margin of both
 *   ends, as `certifySeparation` of physics uses it on played motion.
 */
export function prepareRouteLegs(
  body: IRouteBody, ground: IRouteGround, room: IRouteRoom, clearance: number, spacing: number, gap: number,
): (
  from: IRouteStand,
  piece: IRoutePiece,
  most?: number,
  swift?: boolean,
) => IRouteLeg | null {
  const pace: number = gap > 0 ? Math.min(spacing, gap) / 2 : spacing / 2;

  interface IMark {
    readonly share: number;
    readonly stand: IRouteStand;
    readonly room: number;
    readonly free: number;
    /** Whether the contacts stay on the same even grounds until a border. */
    readonly steady: boolean;
  }

  /**
   * @param most Greatest excess of a limit, metres. Without it no limit may be
   *   broken, and the way between two readings is proven too.
   * @param swift Leaves out the readings that the last one proves clear: no border
   *   lies before them, the ground is even, and no solid is within the way to them.
   *   The answer stays the same, apart from the least distance, which is then that of
   *   fewer readings.
   * @returns Null as soon as a limit is broken by more.
   */
  return (from, piece, most, swift = false) => {
    const allowed: number = most ?? ROUNDING;
    const travel: number = piece.length + body.girth * Math.abs(piece.turn);
    const bend: number | null = piece.length > 0
      ? piece.turn / piece.length
      : null;
    const count: number = Math.max(1, Math.ceil(travel / pace));
    let least: number = Infinity;
    let breach: IRouteBreach | null = null;
    /** Distance beyond the clearance up to which solids are looked for. */
    let sight: number = spacing;

    const crossed: readonly number[] = crossRouteBorders(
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
      const steady: boolean = before !== null && stand.feet.every((
        { ground: under },
        i,
      ) =>
        under >= 0 && under === before.stand.feet[i]!.ground && ground.even(under));
      // Both sides of a border are one place for the solids.
      if (
        before !== null &&
        movedBetween(before.stand, stand, share - before.share) <= ROUNDING
      )
        return { share, stand, room: before.room, free: before.free, steady };
      const { room: distance, free } = room.read(stand, clearance + sight);
      if (swift && free >= clearance + sight) sight *= 2;
      least = Math.min(least, distance);
      if (
        distance < clearance - ROUNDING &&
        (clearance - distance > allowed ||
        !keep(room.miss(stand, clearance)))
      )
        return null;
      return { share, stand, room: distance, free, steady };
    }

    /** The farthest that a point of the body moves over a share of the piece, metres. */
    function movedBetween(
      { up: one, y }: IRouteStand,
      { up: two, y: to }: IRouteStand,
      share: number,
    ): number {
      const lean: number = 2 *
        asinBinary64(Math.min(1, hypotBinary64(one.x - two.x, one.y - two.y, one.z - two.z) / 2));
      return travel * share + Math.abs(to - y) + body.reach * lean;
    }

    function keep(found: IRouteBreach | null): boolean {
      if (found === null || found.excess <= ROUNDING) return true;
      if (found.excess > allowed || found.excess === Infinity) return false;
      if (breach === null || found.excess > breach.excess) breach = found;
      return true;
    }

    function clear(a: IMark, b: IMark): boolean {
      const moved: number = movedBetween(a.stand, b.stand, b.share - a.share);
      if (a.room + b.room - 2 * clearance >= moved || moved <= FINEST * spacing)
        return true;
      // A step of the ground is no longer way to halve.
      if (travel * (b.share - a.share) <= FINEST * spacing) return true;
      const middle: IMark | null = step(a, (a.share + b.share) / 2);
      return middle !== null && clear(a, middle) && clear(middle, b);
    }
  };
}

/** Metres by which rounding may break a limit. */
const ROUNDING: number = 1e-9;
