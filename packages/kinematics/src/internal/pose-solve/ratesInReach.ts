import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { coordinateFreedomOf } from "../motion-measuring/coordinateFreedomOf";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";

/**
 * Bound the free tangent of a settled joint from each neighbouring Hermite gap.
 *
 * With signed mean speed m, neighbour rate u and sought rate v, the
 * endpoint accelerations have magnitudes |6m - 4u - 2v|/h and
 * |6m - 2u - 4v|/h. They bound the whole affine acceleration.
 * Neighbours are guides for this solve. If they disagree, keep the
 * caller's bounds and let the played curve report any excess.
 */
export function ratesInReach(
  { props: { reach, rates }, bodies, freedoms }: Pick<IPoseProblem, "props" | "bodies" | "freedoms">,
  { pose }: Pick<IPoseState, "pose">,
): AutoMovieKinematicsPoseSolve.IRates | null {
  if (!reach?.jointsOnly || (reach.direction === undefined && reach.other?.direction === undefined))
    return rates;
  let result: AutoMovieKinematicsPoseSolve.IRates | undefined;
  for (const { body, rig, columns } of bodies) {
    const here = pose.bodies.find((one) => one.body === body);
    if (!here) continue;
    const neighbours = (reach.other ? [reach, reach.other] : [reach]).map(({ from, over, direction }) => ({
      pose: from.bodies.find((one) => one.body === body), over, direction,
    }));
    for (const [axis, index] of columns.entries()) {
      if (index < 0) continue;
      const { motion, unit, least, most, by } = rig.coordinates[axis]!;
      if (motion === "channel" || by !== null || (unit === "deg" && most - least >= 360)) continue;
      const { acceleration, speed = Infinity } = coordinateFreedomOf(rig, axis) ?? {};
      if (acceleration === undefined) continue;
      const low = rates?.least[index] ?? -Infinity;
      const high = rates?.most[index] ?? Infinity;
      let lower = low;
      let upper = high;
      for (const { pose: other, over, direction } of neighbours) {
        const u = other?.rates?.[axis];
        if (!other || u === undefined || direction === undefined || !(over > 0)) continue;
        const mean = direction * (here.values[axis]! - other.values[axis]!) / over;
        const half = acceleration * over / 2;
        const first = 3 * mean - 2 * u;
        const last = (3 * mean - u) / 2;
        lower = Math.max(lower, -speed, first - half, last - half / 2);
        upper = Math.min(upper, speed, first + half, last + half / 2);
      }
      if (!(lower <= upper) || (lower === low && upper === high)) continue;
      result ??= {
        least: rates?.least.slice() ?? new Float64Array(freedoms.length).fill(-Infinity),
        most: rates?.most.slice() ?? new Float64Array(freedoms.length).fill(Infinity),
      };
      result.least[index] = lower;
      result.most[index] = upper;
    }
  }
  return result ?? rates;
}
