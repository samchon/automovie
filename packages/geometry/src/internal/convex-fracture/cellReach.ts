import {
  MOTION_KEY_ZERO,
  maxMotionKeyFraction,
  scaleMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { type ICorner } from "./ICorner";
import { type IPoint } from "./IPoint";
import { type Scalar } from "./Scalar";
import { dot } from "./dot";
import { subtract } from "./subtract";

export function cellReach(vertices: readonly ICorner[], seed: IPoint): Scalar {
  let furthest: Scalar = MOTION_KEY_ZERO;
  for (const { point } of vertices) {
    const vector: IPoint = subtract(point, seed);
    furthest = maxMotionKeyFraction(furthest, dot(vector, vector));
  }
  return scaleMotionKeyFraction(furthest, 4n);
}
