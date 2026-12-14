import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { UP } from "../../reference-frames/UP";
import { buttonAffordance } from "./buttonAffordance";

/** Require the broad face centres in the rest box, with outward normals. */
export function admitFaces(
  box: IAutoMoviePhysicalShapeBox,
  hinge: IAutoMovieAffordance,
  thumb: IAutoMovieAffordance,
  index: IAutoMovieAffordance,
  filmTime?: number,
): IAutoMovieResult<null, IAutoMovieMotionError, null> {
  const point: ReturnType<typeof AutoMovieCoreRigidTransform.prepareLocalPoint> =
    AutoMovieCoreRigidTransform.prepareLocalPoint(box.transform);
  const turn: ReturnType<typeof AutoMovieCoreRigidTransform.prepareLocalDirection> =
    AutoMovieCoreRigidTransform.prepareLocalDirection(box.transform);
  const sign: number = Math.sign(point(thumb.frame.translation).y);
  for (const [site, face] of [
    [thumb, sign],
    [index, -sign],
  ] as const) {
    const local: IAutoMovieVector3 = point(site.frame.translation);
    const normal: IAutoMovieVector3 = turn(
      AutoMovieCoreQuaternion.rotateVector(site.frame.rotation, UP),
    );
    if (site.kind !== "surface" || site.rides !== hinge.id || site.follows !== undefined || site.materialPart !== box.id ||
        normal.y * face < 0.99 || Math.hypot(local.x, local.y - face * box.halfExtents.y, local.z) > AutoMovieCoreFilmTolerance.REFINEMENT)
      return buttonAffordance(site.id, "both working sites must face outward from the opposite broad face centres of the hinged box", filmTime);
  }
  return { success: true, value: null };
}
