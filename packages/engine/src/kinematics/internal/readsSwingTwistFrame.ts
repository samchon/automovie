import type {
  IAutoMovieAxisFrame,
  IAutoMovieJointAxes,
  IAutoMovieJointRotationFrame,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineKinematics } from "../AutoMovieEngineKinematics";

/*
 * Whether a caller's basis and rest frame are a swing-twist range's own, so
 * that the clinical angles the caller decomposes a rotation into compose back,
 * in the range's frame, to that rotation (`scanJointRom` composes them on the
 * range's axes and rest frame before reading the range): the rotation itself
 * may then be read in their place, up to the rounding of the round trip.
 * Parameter basis: The basis the caller decomposes on, admitted and normalized
 * (`normalizeJointAxes`).
 * Parameter frame: The rest frame the caller lifts its angles by; omitted, they are
 * rest-relative.
 * Parameter joint: The frame the range reads the joint in.
 * Returns: True when the normalized axes, the rotation convention and every
 * axis's sign and neutral agree exactly.
 */
export function readsSwingTwistFrame(
  basis: IAutoMovieJointAxes,
  frame: IAutoMovieRestFrame | undefined,
  joint: IAutoMovieJointRotationFrame,
): boolean {
  const own: IAutoMovieJointAxes = AutoMovieEngineKinematics.normalizeJointAxes(
    joint.axes,
    "swingTwistExcludedSwivels axes",
  );
  function axis(
    a: IAutoMovieAxisFrame | undefined,
    b: IAutoMovieAxisFrame | undefined,
  ): boolean {
    return (
      a === b ||
      (a !== undefined &&
        b !== undefined &&
        a.sign === b.sign &&
        a.neutral === b.neutral)
    );
  }
  return (
    AutoMovieEngineVector3.equals(basis.flexion, own.flexion) &&
    AutoMovieEngineVector3.equals(basis.abduction, own.abduction) &&
    AutoMovieEngineVector3.equals(basis.twist, own.twist) &&
    basis.twistPlacement === own.twistPlacement &&
    basis.rotationOrder === own.rotationOrder &&
    axis(frame?.flexion, joint.frame?.flexion) &&
    axis(frame?.abduction, joint.frame?.abduction) &&
    axis(frame?.twist, joint.frame?.twist)
  );
}
