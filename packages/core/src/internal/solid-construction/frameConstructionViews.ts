import type {
  IAutoMovieConstructionAxis,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { AutoMovieCoreViewAxis } from "../../geometry/surface/AutoMovieCoreViewAxis";
import { AutoMovieCoreViewParallelAxis } from "../../geometry/surface/AutoMovieCoreViewParallelAxis";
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
        value: AutoMovieCoreViewAxis.straight(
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
            ? AutoMovieCoreViewAxis.horizontal()
            : AutoMovieCoreViewAxis.level(
                constructionViewsKnots(axis.origin.x),
                constructionViewsKnots(axis.origin.z),
              ),
      };
    case "curved":
      return {
        success: true,
        value: AutoMovieCoreViewAxis.minimal(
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
        AutoMovieCoreViewAxis.jointed(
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
      return AutoMovieCoreViewParallelAxis.from(axis);
  }
}
