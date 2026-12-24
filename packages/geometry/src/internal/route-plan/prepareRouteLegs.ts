import type { IRouteBody } from "./IRouteBody";
import type { IRouteBreach } from "./IRouteBreach";
import type { IRouteLeg } from "./IRouteLeg";
import type { IRoutePiece } from "./IRoutePiece";
import type { IRouteRoom } from "./IRouteRoom";
import type { IRouteStand } from "./IRouteStand";
import { FINEST } from "./FINEST";
import { moveRoutePose } from "./moveRoutePose";

/** Metres by which rounding may break a limit. */
const ROUNDING: number = 1e-9;

/**
 * Prepare the trial of pieces.
 *
 * The ground is read at places half a spacing apart, or half a gap where that is
 * less. Between two of them the body is clear when the distances at both ends
 * exceed the asked one by more than it moves in between. Where they do not, the
 * interval is halved until it is 1/64 of a spacing, and then both ends decide.
 *
 * @reference `humanoid-path-planner/hpp-core@bc815168`, BSD-2-Clause,
 *   `src/continuous-validation/body-pair-collision.cc:70-128`, the margin of both
 *   ends, as `certifySeparation` of physics uses it on played motion.
 */
export function prepareRouteLegs(
  body: IRouteBody, room: IRouteRoom, clearance: number, spacing: number, gap: number,
): (from: IRouteStand, piece: IRoutePiece, most?: number) => IRouteLeg | null {
  const pace: number = gap > 0 ? Math.min(spacing, gap) / 2 : spacing / 2;

  interface IMark {
    readonly share: number;
    readonly stand: IRouteStand;
    readonly room: number;
  }

  /**
   * @param most Greatest excess of a limit, metres. Without it no limit may be
   *   broken, and the way between two readings is proven too.
   * @returns Null as soon as a limit is broken by more.
   */
  return (from, piece, most) => {
    const allowed: number = most ?? ROUNDING;
    const travel: number = piece.length + body.girth * Math.abs(piece.turn);
    const bend: number | null = piece.length > 0 ? piece.turn / piece.length : null;
    const count: number = Math.max(1, Math.ceil(travel / pace));
    let least: number = Infinity;
    let breach: IRouteBreach | null = null;

    let last: IMark | null = read(0, from);
    for (let i: number = 1; last !== null && i <= count; ++i) {
      const next: IMark | null = step(last, i / count);
      if (next === null || most === undefined && !clear(last, next)) return null;
      last = next;
    }
    return last === null ? null : { to: last.stand, room: least, breach };

    function step({ stand }: IMark, share: number): IMark | null {
      return read(share, body.carry(stand, moveRoutePose(from.pose, piece, share), piece.course, bend));
    }

    /** Read a stand, or null where it breaks a limit by too much. */
    function read(share: number, stand: IRouteStand): IMark | null {
      if (!keep(stand.breach)) return null;
      const distance: number = room.read(stand, clearance + spacing);
      least = Math.min(least, distance);
      if (distance < clearance - ROUNDING && (clearance - distance > allowed || !keep(room.miss(stand, clearance)))) return null;
      return { share, stand, room: distance };
    }

    function keep(found: IRouteBreach | null): boolean {
      if (found === null || found.excess <= ROUNDING) return true;
      if (found.excess > allowed || found.excess === Infinity) return false;
      if (breach === null || found.excess > breach.excess) breach = found;
      return true;
    }

    function clear(a: IMark, b: IMark): boolean {
      const { up: one, y } = a.stand, { up: two, y: to } = b.stand;
      const lean: number = 2 * Math.asin(Math.min(1, Math.hypot(one.x - two.x, one.y - two.y, one.z - two.z) / 2));
      const moved: number = travel * (b.share - a.share) + Math.abs(to - y) + body.reach * lean;
      if (a.room + b.room - 2 * clearance >= moved || moved <= FINEST * spacing) return true;
      // A step of the ground is no longer way to halve.
      if (travel * (b.share - a.share) <= FINEST * spacing) return true;
      const middle: IMark | null = step(a, (a.share + b.share) / 2);
      return middle !== null && clear(a, middle) && clear(middle, b);
    }
  };
}
