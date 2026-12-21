import { AutoMovieGeometryMath as Math3, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { prepareContinuity } from "./prepareContinuity";

// Restore the film contract from HUMAN_MOTION_AUDIT_LIMITS at c86e551ac2^.
// Speed is relative to the hips. Reversal measures the opposed displacement
// on the longer chord's axis, with apparent spikes refined at 24 Hz.
const SPEED = 30;
const REVERSAL = 0.05;
// Independently summed coincident knots can differ by one float64 ULP; at
// straight-leg knee extension acos(1 - eps) shifts joint positions by O(sqrt(eps)).
const ADJACENT_ROUNDOFF = 1e-6;

export function prepareJointRates(
  sample: ReturnType<typeof prepareContinuity>["sample"],
  record: (axis: string, time: number, bone: string, value: number, limit: number) => void,
  unresolved: (axis: string, time: number, reason: string) => void,
) {
  let older: Map<string, Frame> | undefined;
  let start = 0;
  const moves = new Map<string, Vector>();
  function opposed(a: Vector, b: Vector): number {
    const dot = V.dot(a, b);
    return dot < 0 ? -dot / Math.max(V.length(a), V.length(b)) : 0;
  }
  return (before: Map<string, Frame>, current: Map<string, Frame>, middle: number, end: number) => {
    const from = before.get("hips"), to = current.get("hips");
    const travel = from && to && V.subtract(to.position, from.position);
    if (!travel) unresolved("speed", middle, "Joint speed needs both hip observations.");
    let refined: Map<number, ReturnType<typeof sample>> | undefined;
    const adjacent = end - middle <= Number.EPSILON * end && Math3.adjacentFloat64(middle, true) === end;
    for (const [name, frame] of current) {
      const prior = before.get(name);
      if (!prior) continue;
      const move = V.subtract(frame.position, prior.position);
      const delta = travel ? V.distance(move, travel) : 0;
      if (travel && !V.equals(move, travel) && !(adjacent && delta <= ADJACENT_ROUNDOFF))
        record("speed", middle, name, delta / (end - middle), SPEED);
      const last = moves.get(name);
      moves.set(name, move);
      if (!last || !older) continue;
      const coarse = opposed(last, move);
      if (coarse <= REVERSAL) continue;
      const count = Math.max(2, Math.ceil((end - start) * 24 - 1e-9));
      if (!Number.isSafeInteger(count)) {
        unresolved("reversal", middle, "The reversal refinement grid is not representable.");
        continue;
      }
      if (count === 2) {
        record("reversal", middle, name, coarse, REVERSAL);
        continue;
      }
      // All suspect joints share the same intermediate poses.
      refined ??= new Map([[middle, before], [end, current]]);
      let point = older.get(name)?.position;
      let previous: Vector | undefined;
      let time = start;
      for (let k = 1; k <= count; ++k) {
        const t = k === count ? end : start + (end - start) * k / count;
        if (!refined.has(t)) refined.set(t, sample(t));
        const next = refined.get(t)?.get(name)?.position;
        if (!point || !next) {
          unresolved("reversal", t, "Missing joint during reversal refinement.");
          break;
        }
        const delta = V.subtract(next, point);
        if (previous) record("reversal", time, name, opposed(previous, delta), REVERSAL);
        point = next;
        previous = delta;
        time = t;
      }
    }
    older = before;
    start = middle;
  };
}
