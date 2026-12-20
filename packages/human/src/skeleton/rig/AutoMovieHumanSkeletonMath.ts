import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieQuaternionTuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanJointCentres,
  IAutoMovieHumanSkeletonMath,
} from "@automovie/interface";

import { humanSegmentFrameUnit } from "../../internal/kinematics/segment-frame/humanSegmentFrameUnit";
import { humanSkeletonMathBoneAxes } from "../../internal/kinematics/skeleton-math/humanSkeletonMathBoneAxes";
import { humanSkeletonMathFromAxisAngle } from "../../internal/kinematics/skeleton-math/humanSkeletonMathFromAxisAngle";
import { humanSkeletonMathMultiply } from "../../internal/kinematics/skeleton-math/humanSkeletonMathMultiply";
import { humanSkeletonMathRotate } from "../../internal/kinematics/skeleton-math/humanSkeletonMathRotate";

/**
 * Existing registered-frame clinical axes and rigid-transform arithmetic,
 * shared by skeleton preparation and FK. Extracted without changing formulas,
 * operation order or conventions; it owns no pose evaluation or body
 * calibration.
 */
export namespace AutoMovieHumanSkeletonMath {
  /**
   * Clinical axes of one bone from its rest direction d.
   *
   * Flexion turns d toward `flex`, abduction toward `abd` orthogonalized
   * against flexion, twist runs along d with the given sign.
   */
  export function boneAxes(
    bone: string,
    d: AutoMovieVector3Tuple,
    byBone: Map<string, IAutoMovieHumanJointCentres.IJoint>,
  ): IAutoMovieHumanSkeletonMath.IAxes {
    return humanSkeletonMathBoneAxes(bone, d, byBone);
  }

  /** Quaternion of a turn by `degrees` about a unit axis. */
  export function fromAxisAngle(
    axis: AutoMovieVector3Tuple,
    degrees: number,
  ): AutoMovieQuaternionTuple {
    return humanSkeletonMathFromAxisAngle(axis, degrees);
  }

  /** Hamilton product p q. */
  export function multiply(
    p: AutoMovieQuaternionTuple,
    q: AutoMovieQuaternionTuple,
  ): AutoMovieQuaternionTuple {
    return humanSkeletonMathMultiply(p, q);
  }

  /** Rotate v by unit quaternion q. */
  export function rotate(
    q: AutoMovieQuaternionTuple,
    v: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return humanSkeletonMathRotate(q, v);
  }

  /** Sum a + b. */
  export function add(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.add(a, b);
  }

  /** Difference a - b. */
  export function sub(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.sub(a, b);
  }

  /** Scalar multiple. */
  export function times(
    v: AutoMovieVector3Tuple,
    k: number,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.scale(v, k);
  }

  /** Unit vector. */
  export function unit(v: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return humanSegmentFrameUnit(v);
  }
}
