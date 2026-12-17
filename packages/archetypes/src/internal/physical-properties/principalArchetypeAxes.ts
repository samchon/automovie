import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IPlacedArchetypeSolid } from "./IPlacedArchetypeSolid";
import { MASS_BASIS } from "./MASS_BASIS";

/** Rotate the principal basis into model space in X, Y, Z order. */
export function principalArchetypeAxes(
  rotation: IAutoMovieQuaternion,
): NonNullable<IPlacedArchetypeSolid["axes"]> {
  return [
    AutoMovieCoreQuaternion.rotateVector(rotation, MASS_BASIS[0]),
    AutoMovieCoreQuaternion.rotateVector(rotation, MASS_BASIS[1]),
    AutoMovieCoreQuaternion.rotateVector(rotation, MASS_BASIS[2]),
  ];
}
