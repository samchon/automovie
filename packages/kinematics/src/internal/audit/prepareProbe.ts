import { AutoMovieGeometryPhysics as Geometry } from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { rigsOf } from "../performance/retainedRigs";
import { sampleProp } from "../performance/sampleProp";
import { preparePairs } from "./preparePairs";
import { worldJoints } from "./worldJoints";

export function prepareProbe(
  reader: Reader,
  request: Pick<Motion.IPenetration, "subject" | "prop" | "shape" | "bones">,
  self: boolean,
) {
  const rig = rigsOf(reader)?.get(request.subject);
  const profile = rig?.geometry ?? rig?.segments ?? rig?.profile;
  const selected = new Set<string>(request.bones);
  if (!profile || !selected.size || request.bones.some((name) =>
    !profile.segments.some((s) => s.bone === name && s.shapes.length))) return null;
  const pairs = self ? preparePairs(profile, null, selected) : undefined;
  const distances = profile.segments.filter((s) => selected.has(s.bone)).flatMap((s) =>
    s.shapes.map((shape) => ({ bone: s.bone, distance: Geometry.preparePhysicalShapePairDistance(shape, request.shape) })));
  return (instant: Reader.IInstant) => {
    const sample = reader.read(instant);
    if (!sample.success) return null;
    const subject = sample.value.performers.find((s) => s.id === request.subject);
    if (!subject) return null;
    const prop = sampleProp(reader, sample.value, instant, request.prop);
    if (!prop || !("rotation" in prop)) return null;
    const frames: Map<string, Frame> = worldJoints(subject);
    const overlap = pairs?.(frames);
    if (pairs && !overlap) return null;
    let gap = Infinity;
    for (const { bone, distance } of distances) {
      const pose = frames.get(bone);
      if (!pose) return null;
      gap = distance(pose, prop, gap);
    }
    return Math.abs(gap) <= Number.MAX_VALUE ? { gap, self: overlap?.depth } : null;
  };
}
