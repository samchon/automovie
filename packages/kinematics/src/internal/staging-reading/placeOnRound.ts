import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieQuaternion,
  IAutoMovieRigSolidCylinder,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { IDENTITY } from "./IDENTITY";
import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";
import { addFinding } from "./addFinding";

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
  report: IReadingReport,
  segments: ReadingPath,
  site: IAutoMovieRigidTransform,
  { kind, transform, radius, halfLength }: IAutoMovieRigSolidCylinder | IAutoMoviePhysicalShapeCapsule,
  along: number,
  across: number,
): IAutoMovieRigidTransform | null {
  const solid: IAutoMovieRigidTransform = Rigid.prepareRelative(site)(
    transform,
  );
  const axis: IAutoMovieVector3 = Q.rotateVector(solid.rotation, NORMAL);
  const way: IAutoMovieVector3 = { x: along, y: 0, z: across };
  const height: number = -V.dot(solid.position, axis);
  if (kind === "cylinder" && Math.abs(Math.abs(axis.y) - 1) <= UNIT_TOLERANCE) {
    const aside: IAutoMovieVector3 = V.subtract(way, solid.position);
    if (V.length(V.addScaled(aside, axis, -V.dot(aside, axis))) <= radius)
      return { position: way, rotation: IDENTITY.rotation };
    return beyond("The place lies beyond the rim of the flat end.");
  }
  const out: IAutoMovieVector3 = V.scale(
    V.addScaled(solid.position, axis, height),
    -1,
  );
  const distance: number = V.length(out);
  if (
    Math.abs(height) > halfLength ||
    distance <= UNIT_TOLERANCE * radius ||
    V.distance(V.scale(out, 1 / distance), NORMAL) > UNIT_TOLERANCE
  ) {
    addFinding(report, {
      kind: "unsupported",
      segments,
      value: [along, across],
      expected: "A site on the side whose normal comes from the axis",
      reason: `The site leans against the ${kind}, or stands on its round end.`,
      fix: "State the place as an offset from the site.",
    });
    return null;
  }
  const straight: number = V.dot(way, axis);
  if (Math.abs(height + straight) > halfLength)
    return beyond(`The side of the ${kind} ends after ${halfLength - (straight > 0 ? height : -height)} m along its axis.`);
  const turn: IAutoMovieQuaternion = Q.fromAxisAngleVector(
    V.scale(axis, V.dot(way, V.cross(axis, NORMAL)) / radius),
  );
  return {
    position: V.addScaled(
      V.subtract(Q.rotateVector(turn, out), out),
      axis,
      straight,
    ),
    rotation: turn,
  };

  function beyond(reason: string): null {
    addFinding(report, {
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
