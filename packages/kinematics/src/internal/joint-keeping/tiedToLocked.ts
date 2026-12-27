import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieTolerance,
} from "@automovie/interface";

/**
 * List the coordinates that can no longer move when some others are locked, with these.
 *
 * What follows others stands when all of them do. The last open one of those that lead a locked
 * coordinate stands as well, unless it can move to one side at least without moving that one. What
 * is found locks others in turn.
 *
 * A closed loop ties nothing here. The solve keeps it closed.
 *
 * @param values Values of all coordinates at which they are locked.
 * @param tolerance Of the staging. A leader that can go as far as this without its follower is open.
 */
export function tiedToLocked(
  rig: IAutoMovieResolvedRig,
  locked: Iterable<number>,
  values: ArrayLike<number>,
  tolerance: Pick<IAutoMovieTolerance, "distance" | "angle">,
): ReadonlySet<number> {
  const { boundsOf, followersOf, leadersOf } = AutoMovieGeometryRigRoomOperations;
  const all: Set<number> = new Set(locked);
  for (let size: number = -1; size < all.size; ) {
    size = all.size;
    for (const coupling of rig.couplings)
      for (const follower of followersOf(coupling)) {
        const leaders = leadersOf(coupling, follower).filter(
          (leader) => !all.has(leader),
        );
        // Vary the open factors together. At x = y = 0 neither one alone moves x*y.
        const low = Array.from(values);
        const high = Array.from(values);
        for (const leader of leaders) {
          low[leader] = rig.coordinates[leader]!.least;
          high[leader] = rig.coordinates[leader]!.most;
        }
        const room = boundsOf(rig, coupling, follower, low, high)!;
        const open = leaders.filter((leader) =>
          room.leaders.some((one) => one.leader === leader && one.way > 0),
        );
        if (open.length === 0) all.add(follower);
        if (open.length !== 1 || !all.has(follower)) continue;
        const leader = open[0]!;
        const { unit, least, most } = rig.coordinates[leader]!;
        const step: number = unit === "deg"
          ? tolerance.angle
          : tolerance.distance;
        const at: number = values[leader]!;
        const moves = (from: number, to: number): boolean => {
        low[leader] = from;
        high[leader] = to;
        return boundsOf(rig, coupling, follower, low, high)!.leaders.some(
          (one) => one.leader === leader && one.way > 0,
        );
      };
        // At an end of its range a coordinate has no way on that side.
        if (
          (at <= least ||
          moves(Math.max(least, at - step), at)) &&
          (at >= most ||
          moves(at, Math.min(most, at + step)))
        )
          all.add(leader);
      }
  }
  return all;
}
