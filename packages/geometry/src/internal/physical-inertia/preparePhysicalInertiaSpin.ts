import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPhysicalInertiaEntries } from "./IPhysicalInertiaEntries";
import { preparePhysicalPrincipalInertia } from "./preparePhysicalPrincipalInertia";
import { readPhysicalParallelAxisInertia } from "./readPhysicalParallelAxisInertia";

/**
 * Prepare a rigid part's intrinsic angular momentum reader
 * `L = (R diag(I) R^T) omega` about its centre of mass.
 *
 * @reference Goldstein, Poole & Safko, *Classical Mechanics* (3rd ed.), Ch. 5:
 *   rigid-body inertia tensor transformation and angular momentum
 */
export function preparePhysicalInertiaSpin(
  part: IAutoMovieCombinePhysicalMassProperties.IPart,
): (
  rotation: IAutoMovieQuaternion,
  velocity: IAutoMovieVector3,
) => IAutoMovieVector3 {
  const turned: (rotation: IAutoMovieQuaternion) => IPhysicalInertiaEntries =
    preparePhysicalPrincipalInertia(part);
  const moved: IPhysicalInertiaEntries = readPhysicalParallelAxisInertia(
    part.mass,
    part.centerOfMass,
    part.centerOfMass,
  );
  return (
    rotation: IAutoMovieQuaternion,
    velocity: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const own: IPhysicalInertiaEntries = turned(rotation);
    return {
      x:
        (0 + (own[0] + moved[0])) * velocity.x +
        (0 + (own[1] + moved[1])) * velocity.y +
        (0 + (own[2] + moved[2])) * velocity.z,
      y:
        (0 + (own[3] + moved[3])) * velocity.x +
        (0 + (own[4] + moved[4])) * velocity.y +
        (0 + (own[5] + moved[5])) * velocity.z,
      z:
        (0 + (own[6] + moved[6])) * velocity.x +
        (0 + (own[7] + moved[7])) * velocity.y +
        (0 + (own[8] + moved[8])) * velocity.z,
    };
  };
}
