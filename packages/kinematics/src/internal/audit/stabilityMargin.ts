import { AutoMovieGeometryMath as Geometry, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { rigsOf } from "../performance/retainedRigs";
import { capturePoint } from "./capturePoint";
import { humanSignature } from "./humanSignature";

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
  const poses = [];
  for (const instant of [{ filmSecond: start }, at, { filmSecond: end }]) {
    const sample = reader.read(instant);
    if (!sample.success) return sample;
    const row = sample.value.performers.find((p) => p.id === subject);
    if (!row || row.velocity === null || row.angularVelocity === null)
      return missing("The pose or its rate is unavailable at " + instant.filmSecond + ".");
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
