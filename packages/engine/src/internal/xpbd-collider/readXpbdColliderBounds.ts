import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdCollider } from "../../physics/AutoMovieEngineXpbdCollider";
import { boundRotatedPhysicalBox } from "../physical-bounds/boundRotatedPhysicalBox";

/** Bound the collider's local box at its current shape frame. */
export function readXpbdColliderBounds(
  rotation: IAutoMovieQuaternion,
  translation: IAutoMovieVector3,
  box: AutoMovieEngineXpbdCollider.IBox,
): IAutoMoviePhysicalShapeBounds.IResult {
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    translation,
    AutoMovieEngineQuaternion.rotateVector(rotation, box.centre),
  );
  return boundRotatedPhysicalBox(centre, rotation, box.half);
}
