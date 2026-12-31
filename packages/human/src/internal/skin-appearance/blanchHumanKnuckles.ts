import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import type { IHumanFingerBox } from "./IHumanFingerBox";
import type { IHumanFingerJoint } from "./IHumanFingerJoint";
import { boxHumanFingers } from "./boxHumanFingers";

/**
 * Share of the flush that the pale crest of a knuckle loses at every vertex of a rest skin.
 *
 * Skin that is drawn over the head of a bone holds less blood. The crest is strongest on the
 * index finger and weak on the ring and the little one.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the place, breadth and strength of the crest over the flush of a knuckle
 *
 * @param joints Joints of the fingers at rest.
 * @param positions Flat rest positions, metres.
 * @param normals Flat unit normals.
 */
export function blanchHumanKnuckles(
  joints: readonly IHumanFingerJoint[],
  positions: ArrayLike<number>,
  normals: ArrayLike<number>,
): Float32Array {
  const out: Float32Array = new Float32Array(positions.length / 3);
  const hands: readonly IHumanFingerBox[] = boxHumanFingers(
    joints.filter(({ place }) => place === "knuckle"),
    REACH,
  );
  for (let v: number = 0; v < out.length; ++v) {
    const [x, y, z]: readonly [number, number, number] = [
      positions[3 * v]!,
      positions[3 * v + 1]!,
      positions[3 * v + 2]!,
    ];
    for (const hand of hands) {
      if (!hand.holds(x, y, z)) continue;
      for (const { finger, at, along, back, across } of hand.joints) {
        const [dx, dy, dz]: readonly [number, number, number] = [
          1000 * (x - at.x),
          1000 * (y - at.y),
          1000 * (z - at.z),
        ];
        if (dx * dx + dy * dy + dz * dz > REACH * REACH) continue;
        const facing: number = normals[3 *
          v]! * back.x +
          normals[3 * v +
          1]! * back.y +
          normals[3 * v +
          2]! * back.z;
        const side: number = (dx * across.x +
          dy * across.y +
          dz * across.z) /
          3.45;
        const way: number = (dx * along.x + dy * along.y + dz * along.z -
          1) /
          2.9;
        const strength: number = WHOLE *
          (0.23 +
          0.77 * (1 -
          AutoMovieGeometryUnitStepOperations.smoothstepBetween(1, 3, finger)));
        out[v] = Math.max(
          out[v]!, strength * AutoMovieGeometryMath.exp(-side * side - way * way) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(-0.24, 0.54, facing),
        );
      }
    }
  }
  return out;
}

/** Derived: loss of a whole crest, 0.28, over the flush of a knuckle, 0.42, at the source's own settings. */
const WHOLE: number = 0.28 / 0.42;

/** Reach of a knuckle over the skin around it, millimetres. */
const REACH: number = 25;
