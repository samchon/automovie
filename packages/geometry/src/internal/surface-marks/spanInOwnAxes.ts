import type { IAutoMovieRigSolid, IAutoMovieRigidTransform } from "@automovie/interface";

import { inverse } from "../rotation/quaternion/inverse";
import type { ISpan } from "./ISpan";

/**
 * Read the box around a solid along its own axes.
 *
 * @param spanOf Gives the box around the solid for a place of its link.
 * @returns The box about the origin of the link, turned into the axes of the solid.
 */
export function spanInOwnAxes(
  solid: Exclude<IAutoMovieRigSolid, { readonly kind: "terrain" }>,
  spanOf: (place: IAutoMovieRigidTransform) => ISpan,
): ISpan {
  return spanOf({
    position: { x: 0, y: 0, z: 0 },
    rotation: inverse(solid.transform.rotation),
  });
}
