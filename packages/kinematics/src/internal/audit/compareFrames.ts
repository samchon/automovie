import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { samplePeak } from "./samplePeak";

export const compareFrames: Motion["compareFrames"] = (reader, { first, second, at, measure }) => {
  function frame(ref: Motion.ComparisonFrame, sample: Reader.ISample, instant: Reader.IInstant): Frame | null {
    if (ref.type === "world") return ref.transform;
    if (ref.type === "root") {
      const owner = sample.performers.find((row) => row.id === ref.entity);
      return owner ? owner.root : reader.prop(ref.entity, instant).value;
    }
    const owner = sample.performers.find((row) => row.id === ref.performer);
    const matches = owner?.frames.filter((f) => f.type === ref.type && f.performer === ref.performer &&
      f.path.length === ref.path.length && f.path.every((part, i) => part === ref.path[i]) && f.feature === ref.feature);
    if (matches?.length !== 1) return null;
    const { translation, rotation } = matches[0]!.world;
    return { position: translation, rotation };
  }

  let origin: Vector | undefined;
  return samplePeak("motion.compareFrames", reader, at, (sample, instant) => {
    const a = frame(first, sample, instant);
    const b = frame(second, sample, instant);
    if (!a || !b) return null;
    let value: number;
    if (measure === "distance") value = V.distance(a.position, b.position);
    else if (measure === "drift") {
      const relative = Rigid.prepareRelative(b)(a).position;
      origin ??= relative;
      value = V.distance(relative, origin);
    } else {
      const up = { x: 0, y: 1, z: 0 };
      const u = Q.rotateVector(a.rotation, up);
      const v = Q.rotateVector(b.rotation, up);
      value = V.angleBetween(u, v) / Q.DEG2RAD;
    }
    return value;
  });
};
