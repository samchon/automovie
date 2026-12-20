import { AutoMovieGeometryMath as Geometry, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieCompilerMotion as Motion, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { MotionEnvelope } from "../performance/MotionEnvelope";
import { rigsOf } from "../performance/retainedRigs";
import { capturePoint } from "./capturePoint";
import { humanSignature } from "./humanSignature";
import { sameJointFrames } from "./sameJointFrames";
import { worldJoints } from "./worldJoints";

export const stabilityMargin: Motion["stabilityMargin"] = (reader, { subject, at, halfStep, pendulumHipHeights }) => {
  const t = at.filmSecond;
  const start = t - halfStep;
  const end = t + halfStep;
  if (!(reader.interval.start <= start && start < t && t < end && end <= reader.interval.end &&
      pendulumHipHeights > 0 && Number.isFinite(pendulumHipHeights)))
    return motionFailure("motion.stabilityMargin", "range", subject, "a covered central interval and positive length",
      "A centred velocity cannot be read with the supplied interval or pendulum ratio.");
  const missing = (reason: string) => motionFailure("motion.stabilityMargin", "uncertain", subject,
    "measured hip height, posed masses and both complete soles", reason);
  const rig = rigsOf(reader)?.get(subject);
  if (!rig?.hipHeight || !(rig.hipHeight > 0)) return missing("No measured neutral hip height.");
  if (rig.airborne?.some((span) => span.start < end && start < span.end))
    return missing("The central difference crosses an unsupported flight.");
  // A centred difference uses position continuity. Inspect both limits of
  // each retained cut, including cuts that fall between the three samples.
  const bound = MotionEnvelope.of(reader)?.bound(subject, { start, end });
  if (!bound || bound.maximumSpeed === null || !bound.pieces.length)
    return missing("The window has no retained continuous motion enclosure.");
  const atBoundary = new Map<number, Reader.ISubject>();
  for (const { filmSecond } of bound.boundaries) {
    const exact = reader.read({ filmSecond });
    if (!exact.success) return exact;
    const observed = exact.value.performers.find((p) => p.id === subject);
    if (!observed) return missing("No observed pose at a motion boundary.");
    if (filmSecond === start || filmSecond === t || filmSecond === end) atBoundary.set(filmSecond, observed);
    const root = observed.root;
    const joints = worldJoints(observed);
    for (const side of ["left", "right"] as const) {
      if (side === "left" ? filmSecond === start : filmSecond === end) continue;
      const limit = reader.read({ filmSecond, side });
      if (!limit.success) return limit;
      const other = limit.value.performers.find((p) => p.id === subject);
      if (!other || !V.equals(root.position, other.root.position) || !V.equals(root.rotation, other.root.rotation) ||
          root.rotation.w !== other.root.rotation.w || !sameJointFrames(joints, worldJoints(other)))
        return missing("A pose jumps inside the central difference window.");
    }
  }
  const poses = [];
  for (const instant of [{ filmSecond: start }, at, { filmSecond: end }]) {
    let row = "side" in instant && instant.side ? undefined : atBoundary.get(instant.filmSecond);
    if (!row) {
      const sample = reader.read(instant);
      if (!sample.success) return sample;
      row = sample.value.performers.find((p) => p.id === subject);
    }
    if (!row) return missing("The pose is unavailable at " + instant.filmSecond + ".");
    const pose = humanSignature(row, rig);
    const center = pose.centre();
    if (!center) return missing("The physical profile or a segment frame is missing.");
    poses.push({ center, pose });
  }
  const middle = poses[1]!;
  const left = middle.pose.sockets("Left");
  const right = middle.pose.sockets("Right");
  if (!left || !right) return missing("A heel, ball or toe site is missing.");
  const hull = Geometry.prepareConvexHull2D()([...left, ...right]);
  if (hull.length < 3) return missing("The feet do not span a support area.");
  const velocity = V.scale(V.subtract(poses[2]!.center, poses[0]!.center), 1 / (2 * halfStep));
  const point = capturePoint(middle.center, velocity, rig.hipHeight * pendulumHipHeights);
  if (!point) return missing("The extrapolated centre of mass is unrepresentable.");
  const distance = Geometry.prepareNearestHullEdge(hull)(point).distance;
  if (!Number.isFinite(distance)) return missing("The support distance is unrepresentable.");
  return { success: true, value: Geometry.preparePointInHull(hull)(point) ? distance : -distance };
};
