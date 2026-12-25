import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { projectAxisDirection } from "../../internal/axis-direction/projectAxisDirection";
import { reflectAxisDirection } from "../../internal/axis-direction/reflectAxisDirection";
import { unitAxisDirection } from "../../internal/axis-direction/unitAxisDirection";
import type { IAutoMovieAxisDirection } from "../curve/IAutoMovieAxisDirection";
import { AutoMovieGeometrySolidVector } from "../solid/AutoMovieGeometrySolidVector";

/**
 * Scale-safe direction arithmetic for the existing construction axes.
 *
 * Ordinary normal magnitudes retain the original
 * dot/subtract/hypot/reciprocal-multiply order. A subnormal or unrepresentable
 * projected norm instead causes max-component scaling of the input direction
 * before projection. Normalization likewise scales a vector before measuring it
 * when its norm is subnormal or overflows. This preserves direction rather than
 * dividing by a subnormal hypot rounded to one representable step.
 */
export namespace AutoMovieGeometryAxisDirection {
  /**
   * Project a direction off an admitted unit tangent, preserving ordinary
   * arithmetic.
   */
  export function project(
    up: AutoMovieVector3Tuple,
    tangent: AutoMovieVector3Tuple,
    targetNorm: number = Math.hypot(...up),
  ): IAutoMovieAxisDirection.IProjection {
    return projectAxisDirection(up, tangent, targetNorm);
  }

  /**
   * A unit direction, preserving zero/invalid inputs for the caller's admission
   * path.
   */
  export function unit(
    vector: AutoMovieVector3Tuple,
    norm: number = Math.hypot(...vector),
  ): AutoMovieVector3Tuple {
    return unitAxisDirection(vector, norm);
  }

  /**
   * Reflect an admitted unit direction in a Householder normal, retaining the
   * existing ordinary formula.
   */
  export function reflect(
    vector: AutoMovieVector3Tuple,
    direction: AutoMovieVector3Tuple,
    squaredNorm: number = AutoMovieGeometrySolidVector.dot(
      direction,
      direction,
    ),
  ): AutoMovieVector3Tuple {
    return reflectAxisDirection(vector, direction, squaredNorm);
  }
}
