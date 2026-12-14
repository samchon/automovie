import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanGroupSite } from "./IHumanGroupSite";

/**
 * Whether a contact site lies on a placed shape's surface: within the film's
 * site tolerance of it, with the site's normal on the surface's outward side.
 *
 * @param site The world site and its outward normal.
 * @param pose The shape's world placement.
 * @param shape The shape's prepared contact query.
 * @returns Whether the site is on that surface.
 */
export function isOnHumanGroupSurface(
  site: IHumanGroupSite,
  pose: IAutoMovieRigidTransform,
  shape: ReturnType<typeof AutoMovieCorePhysics.prepareShapeContact>,
): boolean {
  const contact = shape.nearest(pose, site.point, site.point);
  return Math.abs(contact.distance) <= AutoMovieCoreFilmTolerance.SITE &&
    AutoMovieCoreVector3.dot(contact.normal, site.normal) > 0;
}
