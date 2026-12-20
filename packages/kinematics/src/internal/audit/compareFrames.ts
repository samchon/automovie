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

import { motionFailure } from "../motion/motionFailure";

export const compareFrames: Motion["compareFrames"] = (reader, { first, second, at, measure }) => {
  const grid = "interval" in at ? at : null;
  const invalid = () => motionFailure("motion.compareFrames", "range", null,
    "a representable covered sampling grid", "The requested grid or measurement cannot be represented.");
  if (grid && (!(grid.interval.start >= reader.interval.start && grid.interval.start <= grid.interval.end &&
    grid.interval.end <= reader.interval.end) ||
    ![grid.rate.numerator, grid.rate.denominator].every((n) => Number.isSafeInteger(n) && n > 0))) return invalid();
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
  let peak: Motion.IPeak | undefined;
  let previous = -Infinity;
  for (let i = 0; ; i++) {
    const instant = "filmSecond" in at ? at :
      { filmSecond: at.interval.start + i * at.rate.denominator / at.rate.numerator };
    const { filmSecond } = instant;
    if (grid && filmSecond > grid.interval.end) break;
    if (!(filmSecond > previous)) return invalid();
    previous = filmSecond;
    const sample = reader.read(instant);
    if (!sample.success) return sample;
    const a = frame(first, sample.value, instant);
    const b = frame(second, sample.value, instant);
    if (!a || !b) return motionFailure("motion.compareFrames", "reference", filmSecond,
      "two retained frames", "A comparison frame is absent or ambiguous.");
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
    if (!(value <= Number.MAX_VALUE)) return invalid();
    if (!peak || value > peak.value) peak = { value, filmSecond };
    if (!grid || filmSecond === grid.interval.end) break;
  }
  return peak ? { success: true, value: peak } : invalid();
};
