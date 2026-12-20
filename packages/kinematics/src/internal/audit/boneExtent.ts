import { AutoMovieGeometryPhysics as Geometry, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieCompilerMotion as Motion } from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { rigsOf } from "../performance/retainedRigs";
import { worldJoints } from "./worldJoints";

export const boneExtent: Motion["boneExtent"] = (reader, { subject, bones, at, along }) => {
  const length = V.length(along);
  if (!bones.length || !(length > 0 && Number.isFinite(length)))
    return motionFailure("motion.boneExtent", "range", subject, "selected bones and a world direction",
      "The projection needs a nonempty selection and a finite nonzero direction.");
  const sample = reader.read(at);
  if (!sample.success) return sample;
  const owner = sample.value.performers.find((row) => row.id === subject);
  const frames = owner && worldJoints(owner);
  const rig = rigsOf(reader)?.get(subject);
  const profile = rig?.segments ?? rig?.profile;
  const axis = V.normalize(along);
  const negative = V.scale(axis, -1);
  let min = Infinity;
  let max = -Infinity;
  for (const bone of new Set(bones)) {
    const frame = frames?.get(bone);
    const segment = profile?.segments.find((s) => s.bone === bone);
    if (!frame || !segment?.shapes.length)
      return motionFailure("motion.boneExtent", "reference", bone, "a posed segment with colliders",
        "The selected bone lacks physical observations.", ["bones", bones.indexOf(bone)]);
    for (const shape of segment.shapes) {
      const support = Geometry.preparePhysicalShapeSupport(shape);
      min = Math.min(min, V.dot(axis, support(frame, negative)));
      max = Math.max(max, V.dot(axis, support(frame, axis)));
    }
  }
  return Number.isFinite(min) && Number.isFinite(max) && min <= max ? { success: true, value: { min, max } } :
    motionFailure("motion.boneExtent", "range", subject, "finite support points", "The extent cannot be represented.");
};
