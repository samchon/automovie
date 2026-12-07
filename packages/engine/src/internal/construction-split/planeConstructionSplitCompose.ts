import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionSkinCut,
  IAutoMovieConstructionSplit,
  IAutoMovieConstructionSplitCompose,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { CONSTRUCTION_VIEWS_SCALE } from "../solid-construction/CONSTRUCTION_VIEWS_SCALE";

export function planeConstructionSplitCompose(
  declared: IAutoMovieConstructionSplit.IPlane,
  frame: IAutoMovieConstructionSplitCompose.IBasis | null,
): IAutoMovieConstructionSkinCut.IPlane | null {
  function carry(a: readonly number[], length: number): AutoMovieVector3Tuple {
    return frame === null
      ? [a[0]! * length, a[1]! * length, a[2]! * length]
      : AutoMovieEngineSolidVector.add(
          AutoMovieEngineSolidVector.add(
            AutoMovieEngineSolidVector.scale(frame.x, a[0]! * length),
            AutoMovieEngineSolidVector.scale(frame.y, a[1]! * length),
          ),
          AutoMovieEngineSolidVector.scale(frame.z, a[2]! * length),
        );
  }
  const normal: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
    carry(declared.normal, 1),
  );
  if (normal === null) return null;
  return {
    point:
      frame === null
        ? carry(declared.point, CONSTRUCTION_VIEWS_SCALE)
        : AutoMovieEngineSolidVector.add(frame.origin, carry(declared.point, CONSTRUCTION_VIEWS_SCALE)),
    normal,
  };
}
