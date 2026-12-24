import type {
  IAutoMovieConstructionAxis,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewAxis } from "../../geometry/loft/IAutoMovieViewAxis";
import { AutoMovieGeometryViewAxis } from "../../geometry/surface/AutoMovieGeometryViewAxis";
import { AutoMovieGeometryViewParallelAxis } from "../../geometry/surface/AutoMovieGeometryViewParallelAxis";
import { rollViewAxis } from "../view-loft-inputs/rollViewAxis";
import { CONSTRUCTION_VIEWS_SCALE } from "./CONSTRUCTION_VIEWS_SCALE";
import { constructionViewsKnots } from "./constructionViewsKnots";
import { pointConstructionViews } from "./pointConstructionViews";
import { vectorConstructionViews } from "./vectorConstructionViews";

export function frameConstructionViews(
  axis: IAutoMovieConstructionAxis,
): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
  switch (axis.type) {
    case "straight":
      return {
        success: true,
        value: AutoMovieGeometryViewAxis.straight(
          pointConstructionViews(axis.origin),
          vectorConstructionViews(axis.u),
          vectorConstructionViews(axis.v),
        ),
      };
    case "level":
      return {
        success: true,
        value:
          axis.origin === null
            ? AutoMovieGeometryViewAxis.horizontal()
            : AutoMovieGeometryViewAxis.level(
                constructionViewsKnots(axis.origin.x),
                constructionViewsKnots(axis.origin.z),
              ),
      };
    case "curved":
      return {
        success: true,
        value: AutoMovieGeometryViewAxis.minimal(
          axis.knots.map(
            (k): IAutoMovieViewAxis.IAxisKnot => ({
              station: k.station * CONSTRUCTION_VIEWS_SCALE,
              point: pointConstructionViews(k.point),
            }),
          ),
          vectorConstructionViews(axis.u),
          axis.step * CONSTRUCTION_VIEWS_SCALE,
        ),
      };
    case "jointed": {
      const base: IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> =
        AutoMovieGeometryViewAxis.jointed(
          axis.centres.map(pointConstructionViews),
          axis.halves.map((h: number): number => h * CONSTRUCTION_VIEWS_SCALE),
          vectorConstructionViews(axis.up),
        );
      if (!base.success || axis.roll === undefined) return base;
      return rollViewAxis(
        base.value,
        axis.roll.from * CONSTRUCTION_VIEWS_SCALE,
        axis.roll.to * CONSTRUCTION_VIEWS_SCALE,
        vectorConstructionViews(axis.roll.up),
      );
    }
    case "parallel":
      return AutoMovieGeometryViewParallelAxis.from(axis);
  }
}
