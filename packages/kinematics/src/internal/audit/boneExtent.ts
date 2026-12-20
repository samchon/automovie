import { AutoMovieGeometryPhysics as Geometry, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { rigsOf } from "../performance/retainedRigs";
import { samplePeak } from "./samplePeak";
import { worldJoints } from "./worldJoints";

export const boneExtent: Motion["boneExtent"] = (reader, { subject, bones, at, along }) => {
  const length = V.length(along);
  if (!bones.length || !(length > 0 && Number.isFinite(length)))
    return motionFailure("motion.boneExtent", "range", subject, "selected bones and a world direction",
      "The projection needs a nonempty selection and a finite nonzero direction.");
  const rig = rigsOf(reader)?.get(subject);
  const profile = rig?.geometry ?? rig?.segments ?? rig?.profile;
  const axis = V.normalize(along);
  const negative = V.scale(axis, -1);
  const available = new Map(profile?.segments.map((s) => [s.bone, s.shapes]));
  const carriers = new Set<string>(bones === "all" ? available.keys() : bones);
  if (!carriers.size) return motionFailure("motion.boneExtent", "reference", subject,
    "physical query colliders", "This subject has no retained segment shapes.");
  const queries = new Map<string, ReturnType<typeof Geometry.preparePhysicalShapeSupport>[]>();
  for (const bone of carriers) {
    const shapes = available.get(bone);
    if (!shapes?.length) return motionFailure("motion.boneExtent", "reference", bone,
      "a posed segment with colliders", "The selected bone lacks physical observations.", ["bones"]);
    queries.set(bone, shapes.map((shape) => Geometry.preparePhysicalShapeSupport(shape)));
  }
  let min = Infinity;
  const peak = samplePeak("motion.boneExtent", reader, at, (sample) => {
    const owner = sample.performers.find((row) => row.id === subject);
    if (!owner) return null;
    const frames = worldJoints(owner);
    let max = -Infinity;
    for (const [bone, supports] of queries) {
      const frame = frames.get(bone);
      if (!frame) return null;
      for (const support of supports) {
        const low = V.dot(axis, support(frame, negative));
        const high = V.dot(axis, support(frame, axis));
        if (!(Number.isFinite(low) && Number.isFinite(high) && low <= high)) return NaN;
        min = Math.min(min, low);
        max = Math.max(max, high);
      }
    }
    return max;
  });
  return peak.success ? { success: true, value: { min, max: peak.value.value } } : peak;
};
