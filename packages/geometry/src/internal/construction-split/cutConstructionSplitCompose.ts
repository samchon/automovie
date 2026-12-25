import type {
  IAutoMovieConstructionSplit,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionSkinCut,
} from "../../geometry/construction/IAutoMovieConstructionSkinCut";
import type {
  IAutoMovieConstructionSplitCompose,
} from "../../geometry/construction/IAutoMovieConstructionSplitCompose";
import type { IPreparedConstructionSkinCut } from "../construction-skin/IPreparedConstructionSkinCut";
import { prepareConstructionSkinCut } from "../construction-skin/prepareConstructionSkinCut";
import { mapGeometryFailureReason } from "../geometry-result/mapGeometryFailureReason";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { CONSTRUCTION_VIEWS_SCALE } from "../solid-construction/CONSTRUCTION_VIEWS_SCALE";
import { planeConstructionSplitCompose } from "./planeConstructionSplitCompose";

export function cutConstructionSplitCompose(
  declared: IAutoMovieConstructionSplit.ICut,
  host: IAutoMovieConstructionSplitCompose.IBasis,
  child: IAutoMovieConstructionSplitCompose.IChild,
  samples: number,
  outPrepared?: { value: IPreparedConstructionSkinCut | null },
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
  const made: ReturnType<typeof prepareConstructionSkinCut> = prepareConstructionSkinCut({
    surface: child.surface,
    planes,
    ...(declared.round === undefined
      ? {}
      : { round: declared.round * CONSTRUCTION_VIEWS_SCALE }),
    into: child.into,
    stations: child.stations,
    samples,
  });
  if (!made.success)
    return mapGeometryFailureReason(
      made,
      (reason) => `the child face ${child.name}'s cut: ${reason}`,
    );
  if (outPrepared !== undefined) outPrepared.value = made.value;
  return { ...made, value: made.value.cut };
}
