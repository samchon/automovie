import { AutoMovieGeometryUnitStepOperations as U, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import { locateHumanFingerJoints } from "./locateHumanFingerJoints";

/**
 * Share of the flush that the pale crest of a knuckle loses at every vertex of a rest skin.
 *
 * Skin that is drawn over the head of a bone holds less blood. The crest is strongest on the
 * index finger and weak on the ring and the little one.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the place, breadth and strength of the crest over the flush of a knuckle
 *
 * @param bones Joints of the figure at rest.
 * @param positions Flat rest positions, metres.
 * @param normals Flat unit normals.
 */
export function blanchHumanKnuckles(
  bones: readonly IAutoMovieResolvedBone[],
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
): Float32Array {
  const out: Float32Array = new Float32Array(positions.length / 3);
  for (const { place, finger, at, along, back, across } of locateHumanFingerJoints(bones)) {
    if (place !== "knuckle") continue;
    const strength: number = WHOLE * (0.23 + 0.77 * (1 - U.smoothstepBetween(1, 3, finger)));
    for (let v: number = 0; v < out.length; ++v) {
      const way: IAutoMovieVector3 = V.create(
        1000 * (positions[3 * v]! - at.x), 1000 * (positions[3 * v + 1]! - at.y), 1000 * (positions[3 * v + 2]! - at.z),
      );
      if (V.dot(way, way) > REACH * REACH) continue;
      const facing: number = V.dot(V.create(normals[3 * v]!, normals[3 * v + 1]!, normals[3 * v + 2]!), back);
      const crest: number = Math.exp(-((V.dot(way, across) / 3.45) ** 2) - ((V.dot(way, along) - 1) / 2.9) ** 2);
      out[v] = Math.max(out[v]!, strength * crest * U.smoothstepBetween(-0.24, 0.54, facing));
    }
  }
  return out;
}

/** Derived: loss of a whole crest, 0.28, over the flush of a knuckle, 0.42, at the source's own settings. */
const WHOLE: number = 0.28 / 0.42;

/** Reach of a knuckle over the skin around it, millimetres. */
const REACH: number = 25;
