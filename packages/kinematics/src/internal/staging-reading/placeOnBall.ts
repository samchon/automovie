import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";
import { addFinding } from "./addFinding";

/**
 * Find a place on a ball in the frame of a site on it: a great circle along `+X`, then one
 * along the turned `+Z`. The frame turns with the surface.
 *
 * @returns `null` with the fault in the report.
 */
export function placeOnBall(
  report: IReadingReport,
  segments: ReadingPath,
  site: IAutoMovieRigidTransform,
  { transform, radius }: IAutoMoviePhysicalShapeSphere,
  along: number,
  across: number,
): IAutoMovieRigidTransform | null {
  const centre: IAutoMovieVector3 = Rigid.prepareRelative(site)(
    transform,
  ).position;
  const distance: number = V.length(centre);
  if (
    distance <= UNIT_TOLERANCE * radius ||
    V.distance(V.scale(centre, -1 / distance), { x: 0, y: 1, z: 0 }) > UNIT_TOLERANCE
  ) {
    addFinding(report, {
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
  const turn: IAutoMovieQuaternion = Q.multiply(
    Q.fromAxisAngleVector({ x: 0, y: 0, z: -along / radius }),
    Q.fromAxisAngleVector({ x: across / radius, y: 0, z: 0 }),
  );
  return {
    position: V.subtract(centre, Q.rotateVector(turn, centre)),
    rotation: turn,
  };
}
