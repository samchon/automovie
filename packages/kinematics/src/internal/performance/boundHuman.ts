import type {
  IAutoMovieMotionInterval as Interval,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { prepareGroupMember } from "../group-contacts/prepareGroupMember";
import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { prepareRootTracks } from "./prepareRootTracks";
import { prepareWalkSweep } from "./prepareWalkSweep";
import type { IRig } from "./retainedRigs";

/** Use the same articulated chain bounds as group contact. An arbitrary
 * live IK correction has no derivative bound from the underlying keys. */
export function boundHuman(
  plan: ReturnType<typeof prepareRootTracks>,
  rig: IRig | undefined,
  fit: ApplyGoals | undefined,
  interval: Interval,
): Reader.IBound | null {
  const motion = plan.articulated?.motion ?? plan.groupMotion;
  if (!rig?.human || !motion || (fit && (!fit.spans || motion.speed || motion.spin ||
      (!plan.articulated && Array.from(motion.joints.values()).some((rate) => rate !== 0))))) return null;
  const { start, end } = interval;
  const spans = fit?.spans ?? [];
  const keys = new Set([start, end]);
  const walks = plan.articulated?.walk ?? [];
  for (const walk of walks) {
    if (fit && (!fit.windows || fit.windows.some((s) => s.start < walk.stop && walk.start < s.end))) return null;
    if (start < walk.start && walk.start < end) keys.add(walk.start);
    if (start < walk.stop && walk.stop < end) keys.add(walk.stop);
  }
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
  let maximumSpeed: number | null = 0;
  const sample = (filmSecond: number, side?: "left" | "right") => plan.sample({ filmSecond, side }, undefined, fit);
  let at = sample(start);
  const ids = at.shapes.map((s) => s.id);
  for (const [i, t] of times.entries()) {
    if (at.errors?.length) return null;
    const next = times[i + 1];
    boundaries.push({ filmSecond: t, at: ids, left: i ? ids : null, right: next === undefined ? null : ids });
    const walk = next !== undefined && walks.find((s) => s.start <= t && t < s.stop);
    const opening = walk && (walk.start === t ? at : sample(walk.start, "right"));
    const sweep = walk && opening && prepareWalkSweep(walk.track.sweep!, opening.subject, rig);
    if (walk && !sweep) return null;
    const joints = new Map(motion.joints);
    for (const span of spans) if (span.start <= t && t < span.end)
      for (const [bone, rate] of span.rates) joints.set(bone, (joints.get(bone) ?? 0) + rate);
    const member = prepareGroupMember({ id: plan.id, sample: () => at,
      groupMotion: { ...motion, joints } }, 0, rig, t, undefined);
    if (!member) return null;
    const closing = next === undefined ? at : sample(next, "left");
    if (closing.errors?.length || (opening && opening.errors?.length)) return null;
    for (const { index, speed, shape, bone } of member.solids) {
      const last = closing.shapes[index]!;
      const swept = sweep && opening ? sweep(bone, opening.shapes[index]!) : structuredClone(shape.bounds);
      if (!swept) return null;
      // Every point lies within half a span of the nearer endpoint.
      const margin = sweep ? 0 : speed * ((next ?? t) - t) / 2;
      for (const axis of ["x", "y", "z"] as const) {
        swept.min[axis] = Math.min(swept.min[axis], last.bounds.min[axis]) - margin;
        swept.max[axis] = Math.max(swept.max[axis], last.bounds.max[axis]) + margin;
        bounds.min[axis] = Math.min(bounds.min[axis], swept.min[axis]);
        bounds.max[axis] = Math.max(bounds.max[axis], swept.max[axis]);
      }
      if (next !== undefined) {
        maximumSpeed = sweep || maximumSpeed === null ? null : Math.max(maximumSpeed, speed);
        pieces.push({ body: plan.id, shape: shape.id, interval: { start: t, end: next },
          bounds: swept, maximumSpeed: sweep ? null : speed });
      }
    }
    if (next !== undefined) at = sample(next);
  }
  return { interval, maximumSpeed, bounds, pieces, boundaries };
}
