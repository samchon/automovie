import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanLimbFrameUnit } from "../../internal/kinematics/limb-frame/humanLimbFrameUnit";

/**
 * The vector arithmetic of the event join: points and directions as triples of
 * millimetres, and the clamped smoothstep its fades use.
 */
export namespace AutoMovieHumanEventJoinVector {
  /** Difference. */
  export function sub(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.sub(a, b);
  }

  /** Sum. */
  export function add(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.add(a, b);
  }

  /** Scalar multiple. */
  export function scale(
    a: AutoMovieVector3Tuple,
    s: number,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.scale(a, s);
  }

  /** Dot product. */
  export function dot(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): number {
    return AutoMovieGeometrySolidVector.dot(a, b);
  }

  /** Cross product. */
  export function cross(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.cross(a, b);
  }

  /** Euclidean length. */
  export function norm(a: AutoMovieVector3Tuple): number {
    return AutoMovieGeometrySolidVector.norm(a);
  }

  /** Unit vector. */
  export function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return humanLimbFrameUnit(a);
  }
}
