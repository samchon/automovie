import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieQuaternion,
  IAutoMovieRigSolidCylinder,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The outward normal of a site in its own frame. */
const NORMAL: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Find a place on a cylinder or a capsule in the frame of a site on it.
 *
 * The side unrolls into a plane, so the part of the way along the axis stays straight and the
 * rest becomes a turn about the axis. The frame turns with the surface. A flat end is a plane
 * up to its rim.
 *
 * @returns `null` with the fault in the report.
 */
export function placeOnRound(
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  site: IAutoMovieRigidTransform,
  { kind, transform, radius, halfLength }: IAutoMovieRigSolidCylinder | IAutoMoviePhysicalShapeCapsule,
  along: number,
  across: number,
): IAutoMovieRigidTransform | null {
  const solid: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareRelative(site)(
    transform,
  );
  const axis: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(solid.rotation, NORMAL);
  const way: IAutoMovieVector3 = { x: along, y: 0, z: across };
  const height: number = -AutoMovieGeometryVector3.dot(solid.position, axis);
  if (
    kind === "cylinder" &&
    Math.abs(Math.abs(axis.y) - 1) <= AutoMovieGeometryRigReadingOperations.UNIT_TOLERANCE
  ) {
    const aside: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(way, solid.position);
    if (AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.addScaled(aside, axis, -AutoMovieGeometryVector3.dot(aside, axis))) <= radius)
      return { position: way, rotation: AutoMovieGeometryRigReadingOperations.IDENTITY.rotation };
    return beyond("The place lies beyond the rim of the flat end.");
  }
  const out: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    AutoMovieGeometryVector3.addScaled(solid.position, axis, height),
    -1,
  );
  const distance: number = AutoMovieGeometryVector3.length(out);
  if (
    Math.abs(height) > halfLength ||
    distance <= AutoMovieGeometryRigReadingOperations.UNIT_TOLERANCE * radius ||
    AutoMovieGeometryVector3.distance(AutoMovieGeometryVector3.scale(out, 1 / distance), NORMAL) > AutoMovieGeometryRigReadingOperations.UNIT_TOLERANCE
  ) {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "unsupported",
      segments,
      value: [along, across],
      expected: "A site on the side whose normal comes from the axis",
      reason: `The site leans against the ${kind}, or stands on its round end.`,
      fix: "State the place as an offset from the site.",
    });
    return null;
  }
  const straight: number = AutoMovieGeometryVector3.dot(way, axis);
  if (Math.abs(height + straight) > halfLength)
    return beyond(`The side of the ${kind} ends after ${halfLength - (straight > 0 ? height : -height)} m along its axis.`);
  const turn: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.fromAxisAngleVector(
    AutoMovieGeometryVector3.scale(axis, AutoMovieGeometryVector3.dot(way, AutoMovieGeometryVector3.cross(axis, NORMAL)) / radius),
  );
  return {
    position: AutoMovieGeometryVector3.addScaled(
      AutoMovieGeometryVector3.subtract(AutoMovieGeometryQuaternion.rotateVector(turn, out), out),
      axis,
      straight,
    ),
    rotation: turn,
  };

  function beyond(reason: string): null {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "range",
      segments,
      value: [along, across],
      expected: `A place on the ${kind}`,
      reason,
      fix: "Take a place on the surface.",
    });
    return null;
  }
}
