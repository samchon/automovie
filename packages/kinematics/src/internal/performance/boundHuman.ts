import type {
  IAutoMovieMotionInterval as Interval,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { prepareGroupMember } from "../group-contacts/prepareGroupMember";
import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { prepareRootTracks } from "./prepareRootTracks";
import type { IRig } from "./retainedRigs";

/** Use the same articulated chain bounds as group contact. An arbitrary
 * live IK correction has no derivative bound from the underlying keys. */
export function boundHuman(
  plan: ReturnType<typeof prepareRootTracks>,
  rig: IRig | undefined,
  fit: ApplyGoals | undefined,
  interval: Interval,
): Reader.IBound | null {
  const motion = plan.groupMotion;
  if (!rig?.human || !motion || (fit && (!fit.spans || motion.speed || motion.spin ||
      Array.from(motion.joints.values()).some((rate) => rate !== 0)))) return null;
  const { start, end } = interval;
  const spans = fit?.spans ?? [];
  const keys = new Set([start, end]);
  for (const t of motion.times) if (start < t && t < end) keys.add(t);
  for (const span of spans) {
    if (start < span.start && span.start < end) keys.add(span.start);
    if (start < span.end && span.end < end) keys.add(span.end);
  }
  const times = [...keys].sort((a, b) => a - b);
  const pieces: Reader.IPiece[] = [];
  const boundaries: Reader.IBoundary[] = [];
  const bounds = { min: { x: Infinity, y: Infinity, z: Infinity },
    max: { x: -Infinity, y: -Infinity, z: -Infinity } };
  let maximumSpeed = 0;
  const sample = (filmSecond: number) => plan.sample({ filmSecond }, undefined, fit);
  let at = sample(start);
  const ids = at.shapes.map((s) => s.id);
  for (const [i, t] of times.entries()) {
    if (at.errors?.length) return null;
    const next = times[i + 1];
    boundaries.push({ filmSecond: t, at: ids, left: i ? ids : null, right: next === undefined ? null : ids });
    const span = spans.find((s) => s.start <= t && t < s.end);
    const member = prepareGroupMember({ id: plan.id, sample: () => at,
      groupMotion: span ? { ...motion, joints: span.rates } : motion }, 0, rig, t, undefined);
    if (!member) return null;
    const closing = next === undefined ? at : sample(next);
    for (const { index, speed, shape } of member.solids) {
      const last = closing.shapes[index]!;
      const swept = structuredClone(shape.bounds);
      // Every point lies within half a span of the nearer endpoint.
      const margin = speed * ((next ?? t) - t) / 2;
      for (const axis of ["x", "y", "z"] as const) {
        swept.min[axis] = Math.min(shape.bounds.min[axis], last.bounds.min[axis]) - margin;
        swept.max[axis] = Math.max(shape.bounds.max[axis], last.bounds.max[axis]) + margin;
        bounds.min[axis] = Math.min(bounds.min[axis], swept.min[axis]);
        bounds.max[axis] = Math.max(bounds.max[axis], swept.max[axis]);
      }
      if (next !== undefined) {
        maximumSpeed = Math.max(maximumSpeed, speed);
        pieces.push({ body: plan.id, shape: shape.id, interval: { start: t, end: next },
          bounds: swept, maximumSpeed: speed });
      }
    }
    at = closing;
  }
  return { interval, maximumSpeed, bounds, pieces, boundaries };
}
