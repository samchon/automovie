import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanLimbFrameUnit } from "../internal/kinematics/limb-frame/humanLimbFrameUnit";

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
    return AutoMovieEngineSolidVector.sub(a, b);
  }

  /** Sum. */
  export function add(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return AutoMovieEngineSolidVector.add(a, b);
  }

  /** Scalar multiple. */
  export function scale(
    a: AutoMovieVector3Tuple,
    s: number,
  ): AutoMovieVector3Tuple {
    return AutoMovieEngineSolidVector.scale(a, s);
  }

  /** Dot product. */
  export function dot(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): number {
    return AutoMovieEngineSolidVector.dot(a, b);
  }

  /** Cross product. */
  export function cross(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return AutoMovieEngineSolidVector.cross(a, b);
  }

  /** Euclidean length. */
  export function norm(a: AutoMovieVector3Tuple): number {
    return AutoMovieEngineSolidVector.norm(a);
  }

  /** Unit vector. */
  export function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return humanLimbFrameUnit(a);
  }
}
