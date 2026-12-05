import { AutoMovieEngineRigidTransform, AutoMovieEngineQuaternion, AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMoviePhysicalShapeBox, IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { UP as PREPARE_HUMAN_HAND_TURNING_BUTTON_UP } from "./UP";
import { buttonAffordance } from "./buttonAffordance";

/** Require the broad face centres in the rest box, with outward normals. */
export function admitFaces(
  box: IAutoMoviePhysicalShapeBox,
  hinge: IAutoMovieAffordance,
  thumb: IAutoMovieAffordance,
  index: IAutoMovieAffordance,
): void {
  const point: ReturnType<typeof AutoMovieEngineRigidTransform.prepareLocalPoint> =
    AutoMovieEngineRigidTransform.prepareLocalPoint(box.transform);
  const turn: ReturnType<typeof AutoMovieEngineRigidTransform.prepareLocalDirection> =
    AutoMovieEngineRigidTransform.prepareLocalDirection(box.transform);
  const sign: number = Math.sign(point(thumb.frame.translation).y);
  for (const [site, face] of [
    [thumb, sign],
    [index, -sign],
  ] as const) {
    const local: IAutoMovieVector3 = point(site.frame.translation);
    const normal: IAutoMovieVector3 = turn(
      AutoMovieEngineQuaternion.rotateVector(site.frame.rotation, PREPARE_HUMAN_HAND_TURNING_BUTTON_UP),
    );
    if (site.kind !== "surface" || site.rides !== hinge.id || site.follows !== undefined || site.materialPart !== box.id ||
        normal.y * face < 0.99 || Math.hypot(local.x, local.y - face * box.halfExtents.y, local.z) > AutoMovieEngineFilmTolerance.REFINEMENT)
      buttonAffordance(site.id, "both working sites must face outward from the opposite broad face centres of the hinged box");
  }
}
