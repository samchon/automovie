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
 * @param masses Those of the links with empty rooms, where the caller has weighed them already.
 */
export function weighFilled(
  rig: IAutoMovieResolvedRig,
  values: ArrayLike<number>,
  masses: readonly IAutoMovieRigMass[] = weighLinks(rig).masses,
): readonly IAutoMovieRigMass[] {
  return AutoMoviePhysicsContentsWeighing.weigh({
    rig,
    masses,
    read: (coordinate) => values[coordinate]!,
  });
}
