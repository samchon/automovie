import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanEffectorHeld,
} from "@automovie/interface";

import type { IRetainedProps } from "../performance/retainedProps";
import type { ShaftOpeningResult } from "./ShaftOpeningResult";

/** Bound the shaft's entire swept disc, including the two planes one
 * shaft radius either side of the lip, and return the full admissible
 * inclination interval `[0, maxInclinationDeg]` rather than a single chosen angle. */
export function shaftOpening(
  props: IRetainedProps,
  held: IAutoMovieMotionHumanEffectorHeld,
  opening: IAutoMovieMotionFrameTargetSite,
  center: Frame,
  rim: Frame,
  radius: number,
): ShaftOpeningResult {
  if (
    !opening.entity ||
    !held.axis ||
    held.axis.edge ||
    held.axis.to !== held.site ||
    held.along !== undefined
  )
    return {
      status: "missingEvidence",
      target: opening.site,
      reason: "The opening passage requires an unkeyed shaft axis terminating at the working site.",
    };
  const face = props.participants?.get(opening.entity)?.affordances?.find(
    (a) => a.id === opening.site,
  );
  const handle = props.participants?.get(held.prop)?.affordances?.find(
    (a) => a.id === held.axis!.from,
  );
  if (
    face?.kind !== "surface" ||
    !face.width ||
    !face.depth ||
    handle?.kind !== "handle" ||
    !handle.aperture
  )
    return {
      status: "missingEvidence",
      target: opening.site,
      reason: "The opening surface dimensions or shaft handle diameter are missing.",
    };
  const local = Rigid.prepareRelative(center)(rim);
  const up = Q.rotateVector(local.rotation, { x: 0, y: 1, z: 0 });
  const parallelSin = Math.sin(Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD);
  if (up.y <= 0 || Math.hypot(up.x, up.z) > parallelSin)
    return {
      status: "missingEvidence",
      target: opening.site,
      reason: "The opening rim normal is not parallel to the circular trace frame.",
    };
  const { x, y, z } = local.position;
  const shaft = handle.aperture / 2;
  const available = Math.min(face.width, face.depth) / 2 -
    Math.hypot(x, z) -
    radius -
    shaft -
    Film.FILM_SITE;
  const depth = y + shaft + Film.FILM_SITE;
  if (shaft <= 0 || y <= 0)
    return {
      status: "missingEvidence",
      target: opening.site,
      reason: "The opening must lie above the circle plane with a positive shaft radius.",
    };
  // Detect overflow in the sum of available radial room and insertion depth.
  if (Math.abs(available + depth) === Infinity)
    return {
      status: "infeasible",
      target: opening.site,
      availableMetres: available,
      depthMetres: depth,
      reason: "The opening clearance arithmetic overflowed binary64 range.",
    };
  if (available <= 0)
    return {
      status: "infeasible",
      target: opening.site,
      availableMetres: available,
      depthMetres: depth,
      reason: `The swept shaft and circle leave ${available.toFixed(4)} m of radial clearance at the opening.`,
    };
  const maxInclinationDeg = Math.atan2(available, depth) * 180 / Math.PI;
  const turnX = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  return {
    status: "admitted",
    minInclinationDeg: 0,
    maxInclinationDeg,
    availableMetres: available,
    depthMetres: depth,
    offsetAt: (inclinationDeg: number): Frame => ({
      position: { x: 0, y: 0, z: 0 },
      rotation: turnX(90 + inclinationDeg),
    }),
    rise: Q.rotateVector(center.rotation, { x: 0, y: depth, z: 0 }),
  };
}
