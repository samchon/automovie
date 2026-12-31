import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMoviePrincipalTensorFrame,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { preparePhysicalInertiaTensor } from "../physical-inertia/preparePhysicalInertiaTensor";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { physicalPrincipalAxes } from "./physicalPrincipalAxes";
import { positiveMoments } from "./positiveMoments";

/**
 * Combine the mass properties of rigid parts by the parallel-axis theorem.
 *
 * The principal axes are solved without dimension, so relative precision is kept at any
 * SI scale.
 *
 * @param parts Rigid parts in one common frame, with positive masses and principal
 *   moments and unit principal rotations.
 * @returns The mass properties of all parts in that frame, the moments ascending.
 * @throws Error when there is no part, a part is not as above, or rounding leaves a
 *   principal moment that is not positive. A RangeError when the sum of the masses
 *   exceeds binary64.
 */
export function combineMassProperties(
  parts: readonly IAutoMovieCombinePhysicalMassProperties.IPart[],
): IAutoMovieCombinePhysicalMassProperties.IPart {
  if (!parts.length)
    throw new Error("Mass properties require at least one component");
  for (const part of parts) {
    if (
      part.mass <= 0 ||
      !positiveMoments(part.inertia) ||
      Math.abs(
        hypotBinary64(
          part.inertiaRotation.x,
          part.inertiaRotation.y,
          part.inertiaRotation.z,
          part.inertiaRotation.w,
        ) - 1,
      ) > UNIT_TOLERANCE
    )
      throw new Error("Invalid component mass properties");
  }
  let mass: number = 0;
  for (const part of parts) mass += part.mass;
  // The own sum of the masses can overflow binary64.
  if (mass === Infinity) throw new RangeError("Combined mass out of range");

  // Normalize positive weights before multiplying positions: a finite mean
  // need not have a representable unnormalized mass-times-position numerator.
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (const part of parts) {
    const weight: number = part.mass / mass;
    x += part.centerOfMass.x * weight;
    y += part.centerOfMass.y * weight;
    z += part.centerOfMass.z * weight;
  }
  const centerOfMass: IAutoMovieVector3 = { x, y, z };
  const tensor: number[][] =
    preparePhysicalInertiaTensor(parts)(parts, centerOfMass);
  const axes3: IAutoMoviePrincipalTensorFrame = physicalPrincipalAxes(tensor);
  const inertia: IAutoMovieVector3 = axes3.moments;
  const inertiaRotation: IAutoMovieQuaternion = axes3.rotation;
  if (!positiveMoments(inertia))
    throw new Error("Invalid computed aggregate principal frame");
  return { mass, centerOfMass, inertia, inertiaRotation };
}
