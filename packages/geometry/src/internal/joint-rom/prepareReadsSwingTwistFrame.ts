import type {
  IAutoMovieAxisFrame,
  IAutoMovieJointAxes,
  IAutoMovieJointRotationFrame,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { prepareSameAxis } from "./prepareSameAxis";

const normalizeClinicalJointAxes = AutoMovieGeometryKinematicsOperations.normalizeClinicalJointAxes;
const equals = AutoMovieGeometryVector3.equals;

/**
 * Prepare whether a caller's basis and rest frame are a swing-twist range's own,
 * so that the clinical angles the caller decomposes a rotation into compose back,
 * in the range's frame, to that rotation (`scanJointRom` composes them on the
 * range's axes and rest frame before reading the range): the rotation itself
 * may then be read in their place, up to the rounding of the round trip.
 * Parameter joint: The frame the range reads the joint in.
 * Returns: A reader of the basis the caller decomposes on, admitted and
 * normalized (`normalizeJointAxes`), and the rest frame it lifts its angles by;
 * omitted, they are rest-relative: true when the normalized axes, the rotation
 * convention and every axis's sign and neutral agree exactly.
 */
export function prepareReadsSwingTwistFrame(
  joint: IAutoMovieJointRotationFrame,
): (
  basis: IAutoMovieJointAxes,
  frame: IAutoMovieRestFrame | undefined,
) => boolean {
  const own: IAutoMovieJointAxes = normalizeClinicalJointAxes(
    joint.axes,
    "swingTwistExcludedSwivels axes",
  );
  const flexion: (axis: IAutoMovieAxisFrame | undefined) => boolean =
    prepareSameAxis(joint.frame?.flexion);
  const abduction: (axis: IAutoMovieAxisFrame | undefined) => boolean =
    prepareSameAxis(joint.frame?.abduction);
  const twist: (axis: IAutoMovieAxisFrame | undefined) => boolean =
    prepareSameAxis(joint.frame?.twist);
  return (
    basis: IAutoMovieJointAxes,
    frame: IAutoMovieRestFrame | undefined,
  ): boolean =>
    equals(basis.flexion, own.flexion) &&
    equals(basis.abduction, own.abduction) &&
    equals(basis.twist, own.twist) &&
    basis.twistPlacement === own.twistPlacement &&
    basis.rotationOrder === own.rotationOrder &&
    flexion(frame?.flexion) &&
    abduction(frame?.abduction) &&
    twist(frame?.twist);
}
