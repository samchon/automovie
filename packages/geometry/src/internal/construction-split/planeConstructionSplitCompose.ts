import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSplit,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionSkinCut,
} from "../../geometry/construction/IAutoMovieConstructionSkinCut";
import type {
  IAutoMovieConstructionSplitCompose,
} from "../../geometry/construction/IAutoMovieConstructionSplitCompose";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { CONSTRUCTION_VIEWS_SCALE } from "../solid-construction/CONSTRUCTION_VIEWS_SCALE";

export function planeConstructionSplitCompose(
  declared: IAutoMovieConstructionSplit.IPlane,
  frame: IAutoMovieConstructionSplitCompose.IBasis | null,
): IAutoMovieConstructionSkinCut.IPlane | null {
  function carry(a: readonly number[], length: number): AutoMovieVector3Tuple {
    return frame === null
      ? [a[0]! * length, a[1]! * length, a[2]! * length]
      : AutoMovieGeometrySolidVector.add(
          AutoMovieGeometrySolidVector.add(
            AutoMovieGeometrySolidVector.scale(frame.x, a[0]! * length),
            AutoMovieGeometrySolidVector.scale(frame.y, a[1]! * length),
          ),
          AutoMovieGeometrySolidVector.scale(frame.z, a[2]! * length),
        );
  }
  const normal: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    carry(declared.normal, 1),
  );
  if (normal === null) return null;
  return {
    point:
      frame === null
        ? carry(declared.point, CONSTRUCTION_VIEWS_SCALE)
        : AutoMovieGeometrySolidVector.add(frame.origin, carry(declared.point, CONSTRUCTION_VIEWS_SCALE)),
    normal,
  };
}
