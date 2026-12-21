import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IRetainedProps } from "../performance/retainedProps";

/** Bound the shaft's entire swept disc, including the two planes one
 * shaft radius either side of the lip. A parallel insertion at the
 * same attitude can only decrease the radial excursion at the lip. */
export function shaftOpening(
  props: IRetainedProps,
  held: IAutoMovieMotionHumanEffectorHeld,
  opening: IAutoMovieMotionFrameTargetSite,
  center: Frame,
  rim: Frame,
  radius: number,
) {
  if (!opening.entity || !held.axis || held.axis.edge || held.axis.to !== held.site || held.along !== undefined) return;
  const face = props.participants?.get(opening.entity)?.affordances?.find((a) => a.id === opening.site);
  const handle = props.participants?.get(held.prop)?.affordances?.find((a) => a.id === held.axis!.from);
  if (face?.kind !== "surface" || !face.width || !face.depth || handle?.kind !== "handle" || !handle.aperture) return;
  const local = Rigid.prepareRelative(center)(rim);
  const up = Q.rotateVector(local.rotation, { x: 0, y: 1, z: 0 });
  if (!(up.y > 0 && Math.hypot(up.x, up.z) <= Number.EPSILON * 8)) return;
  const { x, y, z } = local.position;
  const shaft = handle.aperture / 2;
  const available = Math.min(face.width, face.depth) / 2 - Math.hypot(x, z) - radius - shaft - Film.FILM_SITE;
  const depth = y + shaft + Film.FILM_SITE;
  if (!(shaft > 0 && y > 0 && available > 0 && Number.isFinite(available + depth))) return;
  // Split the radial allowance equally between inclination and clearance.
  const inclination = Math.atan2(available / 2, depth) * 180 / Math.PI;
  return {
    offset: { position: { x: 0, y: 0, z: 0 }, rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90 + inclination) },
    rise: Q.rotateVector(center.rotation, { x: 0, y: depth, z: 0 }),
  };
}
