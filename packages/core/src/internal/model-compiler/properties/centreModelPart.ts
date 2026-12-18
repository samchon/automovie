import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import type { IModelPartReading } from "../IModelPartReading";
import { averageModelPoints } from "./averageModelPoints";

/**
 * The centre of a part's volume in the part's frame, or `null` for a part
 * without a solid.
 *
 * Follows `mjCBody::InertiaFromGeom` of MuJoCo `da8449a12f`
 * (`src/user/user_objects.cc`) at one density.
 */
export function centreModelPart({
  solids,
}: Pick<IModelPartReading, "solids">): IAutoMovieVector3 | null {
  let volume: number = 0;
  for (const [solid] of solids) volume += solid.volume;
  return volume === 0
    ? null
    : averageModelPoints(
        solids.map(([solid, frame]: (typeof solids)[number]) => [
          placeCentre(solid.centroid, frame),
          solid.volume,
        ]),
        volume,
      );
}

function placeCentre(
  centroid: IAutoMovieVector3,
  frame: IAutoMovieRigidTransform,
): IAutoMovieVector3 {
  return preparePoint(frame)(centroid);
}
