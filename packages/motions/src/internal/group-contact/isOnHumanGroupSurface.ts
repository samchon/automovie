import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
  shape: ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>,
): boolean {
  const contact = shape.nearest(pose, site.point, site.point);
  return Math.abs(contact.distance) <= AutoMovieEngineFilmTolerance.SITE &&
    AutoMovieEngineVector3.dot(contact.normal, site.normal) > 0;
}
