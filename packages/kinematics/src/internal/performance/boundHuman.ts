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
  if (!rig?.human || !motion || (fit && (!fit.spans || (fit.spans.length && (motion.speed || motion.spin ||
      Array.from(motion.joints.values()).some((rate) => rate !== 0)))))) return null;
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
  const sample = (filmSecond: number, side?: "left" | "right") => plan.sample({ filmSecond, side }, undefined, fit);
  let at = sample(start);
  const ids = at.shapes.map((s) => s.id);
  for (const [i, t] of times.entries()) {
    if (at.errors?.length) return null;
    const next = times[i + 1];
    boundaries.push({ filmSecond: t, at: ids, left: i ? ids : null, right: next === undefined ? null : ids });
    let groupMotion = motion;
    if (spans.length) {
      const joints = new Map(motion.joints);
      for (const span of spans) if (span.start <= t && t < span.end)
        for (const [bone, rate] of span.rates) joints.set(bone, (joints.get(bone) ?? 0) + rate);
      groupMotion = { ...motion, joints };
    }
    const member = prepareGroupMember({ id: plan.id, sample: () => at,
      groupMotion }, 0, rig, t, undefined);
    if (!member) return null;
    const closing = next === undefined ? at : sample(next, "left");
    if (closing.errors?.length) return null;
    for (const { index, speed, shape } of member.solids) {
      const last = closing.shapes[index]!;
      const base = shape.bounds;
      const swept = {
        min: { x: base.min.x, y: base.min.y, z: base.min.z },
        max: { x: base.max.x, y: base.max.y, z: base.max.z },
      };
      // Every point lies within half a span of the nearer endpoint.
      const margin = speed * ((next ?? t) - t) / 2;
      const lmin = last.bounds.min, lmax = last.bounds.max;
      swept.min.x = Math.min(swept.min.x, lmin.x) - margin;
      swept.max.x = Math.max(swept.max.x, lmax.x) + margin;
      swept.min.y = Math.min(swept.min.y, lmin.y) - margin;
      swept.max.y = Math.max(swept.max.y, lmax.y) + margin;
      swept.min.z = Math.min(swept.min.z, lmin.z) - margin;
      swept.max.z = Math.max(swept.max.z, lmax.z) + margin;
      bounds.min.x = Math.min(bounds.min.x, swept.min.x);
      bounds.max.x = Math.max(bounds.max.x, swept.max.x);
      bounds.min.y = Math.min(bounds.min.y, swept.min.y);
      bounds.max.y = Math.max(bounds.max.y, swept.max.y);
      bounds.min.z = Math.min(bounds.min.z, swept.min.z);
      bounds.max.z = Math.max(bounds.max.z, swept.max.z);
      if (next !== undefined) {
        maximumSpeed = Math.max(maximumSpeed, speed);
        pieces.push({ body: plan.id, shape: shape.id, interval: { start: t, end: next },
          bounds: swept, maximumSpeed: speed });
      }
    }
    if (next !== undefined) at = sample(next);
  }
  return { interval, maximumSpeed, bounds, pieces, boundaries };
}
