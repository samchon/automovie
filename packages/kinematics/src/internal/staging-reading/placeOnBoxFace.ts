import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieRigSolid,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { IDENTITY } from "./IDENTITY";
import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";
import { addFinding } from "./addFinding";

/** Find a place on the face of a box that a site stands on, in the site's frame. */
export function placeOnBoxFace(
  report: IReadingReport,
  segments: ReadingPath,
  site: IAutoMovieRigidTransform,
  { transform, halfExtents }: Extract<IAutoMovieRigSolid, { readonly kind: "box" }>,
  along: number,
  across: number,
): IAutoMovieRigidTransform | null {
  const local: IAutoMovieRigidTransform = Rigid.prepareRelative(transform)(
    site,
  );
  const normal: IAutoMovieVector3 = Rigid.prepareDirection(local)({
    x: 0,
    y: 1,
    z: 0,
  });
  const place: IAutoMovieVector3 = Rigid.preparePoint(local)({
    x: along,
    y: 0,
    z: across,
  });
  const axes: readonly (keyof IAutoMovieVector3)[] = ["x", "y", "z"];
  const face: keyof IAutoMovieVector3 | undefined = axes.find(
    (axis): boolean => Math.abs(Math.abs(normal[axis]) - 1) <= UNIT_TOLERANCE,
  );
  if (face === undefined) {
    addFinding(report, {
      kind: "unsupported",
      segments,
      value: [along, across],
      expected: "A site whose normal is that of a face",
      reason: "The site leans over an edge or a corner of the box.",
      fix: "State the place as an offset from the site.",
    });
    return null;
  }
  if (
    axes.every((axis): boolean => axis === face || Math.abs(place[axis]) <= halfExtents[axis])
  )
    return { position: { x: along, y: 0, z: across }, rotation: IDENTITY.rotation };
  addFinding(report, {
    kind: "range",
    segments,
    value: [along, across],
    expected: "A place on the face of the box",
    reason: "The place lies beyond the edge of the face.",
    fix: "Take a place on the face.",
  });
  return null;
}
