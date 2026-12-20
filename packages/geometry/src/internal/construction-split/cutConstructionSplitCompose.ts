import type {
  IAutoMovieConstructionSkinCut,
  IAutoMovieConstructionSplit,
  IAutoMovieConstructionSplitCompose,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometryConstructionSkinCut } from "../../geometry/construction/AutoMovieGeometryConstructionSkinCut";
import { createConstructionSkinCut } from "../construction-skin/createConstructionSkinCut";
import { mapGeometryFailureReason } from "../geometry-result/mapGeometryFailureReason";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { CONSTRUCTION_VIEWS_SCALE } from "../solid-construction/CONSTRUCTION_VIEWS_SCALE";
import { planeConstructionSplitCompose } from "./planeConstructionSplitCompose";

export function cutConstructionSplitCompose(
  declared: IAutoMovieConstructionSplit.ICut,
  host: IAutoMovieConstructionSplitCompose.IBasis,
  child: IAutoMovieConstructionSplitCompose.IChild,
  samples: number,
): IAutoMovieResult<IAutoMovieConstructionSkinCut.ICut, IAutoMovieGeometryError, null> {
  const frame: IAutoMovieConstructionSplitCompose.IBasis | null =
    declared.frame === "tree"
      ? null
      : declared.frame === "host"
        ? host
        : child.basis;
  const planes: IAutoMovieConstructionSkinCut.IPlane[] = [];
  for (const p of declared.planes) {
    const made: IAutoMovieConstructionSkinCut.IPlane | null = planeConstructionSplitCompose(
      p,
      frame,
    );
    if (made === null)
      return refuseGeometry("construction", `the child face ${child.name}'s cut has a plane without a normal`);
    planes.push(made);
  }
  const made: ReturnType<typeof AutoMovieGeometryConstructionSkinCut.create> = createConstructionSkinCut({
    surface: child.surface,
    planes,
    ...(declared.round === undefined
      ? {}
      : { round: declared.round * CONSTRUCTION_VIEWS_SCALE }),
    into: child.into,
    stations: child.stations,
    samples,
  });
  return !made.success
    ? mapGeometryFailureReason(
        made,
        (reason) => `the child face ${child.name}'s cut: ${reason}`,
      )
    : made;
}
