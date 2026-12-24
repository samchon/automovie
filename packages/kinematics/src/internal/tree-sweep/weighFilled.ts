import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigMass,
} from "@automovie/interface";
import { AutoMoviePhysicsContentsWeighing } from "@automovie/physics";

import { weighLinks } from "./weighLinks";

/**
 * Give the mass of each link of a rig with its rooms as full as they are.
 *
 * @param values The value of each coordinate, by its number.
 */
export function weighFilled(
  rig: IAutoMovieResolvedRig,
  values: ArrayLike<number>,
): readonly IAutoMovieRigMass[] {
  return AutoMoviePhysicsContentsWeighing.weigh({
    rig,
    masses: weighLinks(rig).masses,
    read: (coordinate) => values[coordinate]!,
  });
}
