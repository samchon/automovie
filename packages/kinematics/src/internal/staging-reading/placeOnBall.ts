import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Find a place on a ball in the frame of a site on it: a great circle along `+X`, then one
 * along the turned `+Z`. The frame turns with the surface.
 *
 * @returns `null` with the fault in the report.
 */
export function placeOnBall(
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  site: IAutoMovieRigidTransform,
  { transform, radius }: IAutoMoviePhysicalShapeSphere,
  along: number,
  across: number,
): IAutoMovieRigidTransform | null {
  const centre: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareRelative(site)(
    transform,
  ).position;
  const distance: number = AutoMovieGeometryVector3.length(centre);
  if (
    distance <= AutoMovieGeometryRigReadingOperations.UNIT_TOLERANCE * radius ||
    AutoMovieGeometryVector3.distance(AutoMovieGeometryVector3.scale(centre, -1 / distance), { x: 0, y: 1, z: 0 }) > AutoMovieGeometryRigReadingOperations.UNIT_TOLERANCE
  ) {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "unsupported",
      segments,
      value: [along, across],
      expected: "A site whose normal comes from the centre of the ball",
      reason: "The site leans against the surface of the ball.",
      fix: "State the place as an offset from the site.",
    });
    return null;
  }
  // A positive turn about Z leads to -X, and one about X to +Z.
  const turn: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: 0, y: 0, z: -along / radius }),
    AutoMovieGeometryQuaternion.fromAxisAngleVector({ x: across / radius, y: 0, z: 0 }),
  );
  return {
    position: AutoMovieGeometryVector3.subtract(centre, AutoMovieGeometryQuaternion.rotateVector(turn, centre)),
    rotation: turn,
  };
}
