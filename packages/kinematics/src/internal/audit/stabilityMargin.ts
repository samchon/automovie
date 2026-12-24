import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import { MotionEnvelope } from "../performance/MotionEnvelope";
import { rigsOf } from "../performance/retainedRigs";
import { humanSignature } from "./humanSignature";
import { sameFrame } from "./sameFrame";
import { sameJointFrames } from "./sameJointFrames";
import { worldJoints } from "./worldJoints";

export const stabilityMargin: Motion["audit"]["stabilityMargin"] = (
  reader,
  { subject, at, halfStep, pendulumHipHeights },
) => {
  const t = at.filmSecond;
  const start = t - halfStep;
  const end = t + halfStep;
  if (
    reader.interval.start > start ||
    start >= t ||
    t >= end ||
    end > reader.interval.end ||
    pendulumHipHeights <= 0
  )
    return motionFailure("motion.stabilityMargin", "range", subject, "a covered central interval and positive length",
      "A centred velocity cannot be read with the supplied interval or pendulum ratio.");
  const missing = (reason: string) => motionFailure(
    "motion.stabilityMargin",
    "uncertain",
    subject,
    "measured hip height, posed masses and both complete soles",
    reason,
  );
  const rig = rigsOf(reader)?.get(subject);
  if (!rig?.hipHeight || rig.hipHeight <= 0)
    return missing("No measured neutral hip height.");
  if (rig.airborne?.some((span) => span.start < end && start < span.end))
    return missing("The central difference crosses an unsupported flight.");
  // A centred difference uses position continuity. Inspect both limits of
  // each retained cut, including cuts that fall between the three samples.
  const bound = MotionEnvelope.of(reader)?.bound(subject, { start, end });
  if (!bound || bound.maximumSpeed === null || !bound.pieces.length)
    return missing("The window has no retained continuous motion enclosure.");
  function findSubject(
    performers: readonly Reader.ISubject[],
  ): Reader.ISubject | undefined {
    for (let i = 0; i < performers.length; ++i) {
      if (performers[i]!.id === subject) return performers[i]!;
    }
    return undefined;
  }
  const atBoundary = new Map<number, Reader.ISubject>();
  for (let i = 0; i < bound.boundaries.length; ++i) {
    const { filmSecond } = bound.boundaries[i]!;
    const exact = reader.read({ filmSecond });
    if (!exact.success) return exact;
    const observed = findSubject(exact.value.performers);
    if (!observed) return missing("No observed pose at a motion boundary.");
    if (filmSecond === start || filmSecond === t || filmSecond === end)
      atBoundary.set(filmSecond, observed);
    const root = observed.root;
    const joints = worldJoints(observed);
    for (let s = 0; s < 2; ++s) {
      const side = s === 0 ? "left" : "right";
      if (s === 0 ? filmSecond === start : filmSecond === end) continue;
      const limit = reader.read({ filmSecond, side });
      if (!limit.success) return limit;
      const other = findSubject(limit.value.performers);
      if (
        !other ||
        !sameFrame(root, other.root) ||
        !sameJointFrames(joints, worldJoints(other))
      )
        return missing("A pose jumps inside the central difference window.");
    }
  }
  const poses = [];
  for (const instant of [{ filmSecond: start }, at, { filmSecond: end }]) {
    let row = "side" in instant && instant.side
      ? undefined
      : atBoundary.get(instant.filmSecond);
    if (!row) {
      const sample = reader.read(instant);
      if (!sample.success) return sample;
      row = findSubject(sample.value.performers);
    }
    if (!row)
      return missing("The pose is unavailable at " + instant.filmSecond + ".");
    const pose = humanSignature(row, rig);
    const center = pose.centre();
    if (!center)
      return missing("The physical profile or a segment frame is missing.");
    poses.push({ center, pose });
  }
  const middle = poses[1]!;
  const left = middle.pose.sockets("Left");
  const right = middle.pose.sockets("Right");
  if (!left || !right) return missing("A heel, ball or toe site is missing.");
  const velocity = V.scale(
    V.subtract(poses[2]!.center, poses[0]!.center),
    1 / (2 * halfStep),
  );
  const resolved = Balance.resolveCapturePoint({
    center: middle.center,
    velocity,
    floor: middle.center.y,
    pendulumLength: rig.hipHeight * pendulumHipHeights,
  });
  if (!resolved.success)
    return missing("The extrapolated centre of mass is unrepresentable.");
  const evaluated = Balance.evaluateSupportMargin(
    resolved.value.capturePoint,
    [...left, ...right],
    0,
  );
  if (evaluated.hull.length < 3)
    return missing("The feet do not span a support area.");
  return { success: true, value: evaluated.margin };
};
