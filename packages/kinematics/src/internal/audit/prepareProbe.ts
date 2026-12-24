import { AutoMovieGeometryPhysics as Geometry } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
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
  if (!profile || !selected.size) return null;
  const matched = new Set<string>();
  const distances: { bone: string; distance: ReturnType<typeof Geometry.preparePhysicalShapePairDistance> }[] = [];
  for (let i = 0; i < profile.segments.length; ++i) {
    const segment = profile.segments[i]!;
    if (!selected.has(segment.bone) || !segment.shapes.length) continue;
    matched.add(segment.bone);
    for (let j = 0; j < segment.shapes.length; ++j)
      distances.push({
        bone: segment.bone,
        distance: Geometry.preparePhysicalShapePairDistance(segment.shapes[j]!, request.shape),
      });
  }
  if (matched.size !== selected.size) return null;
  const pairs = self ? preparePairs(profile, null, selected) : undefined;
  return (instant: Reader.IInstant) => {
    const sample = reader.read(instant);
    if (!sample.success) return null;
    const performers = sample.value.performers;
    let subject: Reader.ISample["performers"][number] | undefined;
    for (let i = 0; i < performers.length; ++i) {
      if (performers[i]!.id === request.subject) {
        subject = performers[i]!;
        break;
      }
    }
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
    return Math.abs(gap) <= Number.MAX_VALUE
      ? { gap, self: overlap?.depth }
      : null;
  };
}
