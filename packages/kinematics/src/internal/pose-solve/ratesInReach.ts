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
 * Neighbours are guides for this solve. Where two of these bounds exclude
 * each other, the rates from one to the other stay: beyond both, each of them
 * is only missed by more. The played curve reports the excess. The caller's
 * bounds always hold.
 */
export function ratesInReach(
  { props: { reach, rates }, bodies, freedoms }: Pick<IPoseProblem, "props" | "bodies" | "freedoms">,
  { pose }: Pick<IPoseState, "pose">,
): AutoMovieKinematicsPoseSolve.IRates | null {
  if (!reach?.jointsOnly || (reach.direction === undefined && reach.other?.direction === undefined))
    return rates;
  const hereByBody = new Map(pose.bodies.map((one) => [one.body, one]));
  const neighbourMaps = (reach.other ? [reach, reach.other] : [reach]).map(
    ({ from, over, direction }) => ({
      byBody: new Map(from.bodies.map((one) => [one.body, one])),
      over,
      direction,
    }),
  );
  let result: AutoMovieKinematicsPoseSolve.IRates | undefined;
  for (const { body, rig, columns } of bodies) {
    const here = hereByBody.get(body);
    if (!here) continue;
    const neighbours = neighbourMaps.map(({ byBody, over, direction }) => ({
      pose: byBody.get(body),
      over,
      direction,
    }));
    for (const [axis, index] of columns.entries()) {
      if (index < 0) continue;
      const { motion, unit, least, most, by } = rig.coordinates[axis]!;
      if (motion === "channel" || by !== null || (unit === "deg" && most - least >= 360)) continue;
      const { acceleration, speed = Infinity } = coordinateFreedomOf(rig, axis) ?? {};
      if (acceleration === undefined) continue;
      const low = rates?.least[index] ?? -Infinity;
      const high = rates?.most[index] ?? Infinity;
      let slowest = -Infinity;
      let fastest = Infinity;
      for (const { pose: other, over, direction } of neighbours) {
        const u = other?.rates?.[axis];
        if (!other || u === undefined || direction === undefined || over <= 0) continue;
        const mean = direction * (here.values[axis]! - other.values[axis]!) / over;
        const half = acceleration * over / 2;
        const first = 3 * mean - 2 * u;
        const last = (3 * mean - u) / 2;
        let below = Math.max(first - half, last - half / 2);
        let above = Math.min(first + half, last + half / 2);
        // No rate keeps the limit at both ends of this gap. The ones between miss it least.
        if (below > above) [below, above] = [above, below];
        slowest = Math.max(slowest, below);
        fastest = Math.min(fastest, above);
      }
      // No neighbour has a rate.
      if (slowest === -Infinity && fastest === Infinity) continue;
      // For disjoint ranges their nearest endpoints bound the compromise.
      if (slowest > fastest) [slowest, fastest] = [fastest, slowest];
      // The ramp can reach the speed cap before the knot. A single
      // cubic then needs a tangent beyond the cap to keep its endpoint
      // accelerations. Among legal rates the nearest end misses least.
      const bottom = Math.max(low, -speed);
      const top = Math.min(high, speed);
      if (bottom > top) continue;
      const lower = Math.min(top, Math.max(bottom, slowest));
      const upper = Math.max(bottom, Math.min(top, fastest));
      if (lower === low && upper === high) continue;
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
