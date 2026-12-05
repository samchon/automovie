import type { IAutoMovieMotionHumanMedium } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import type { IMeasure as IHumanMediumWalkMeasure } from "./IMeasure";

/**
 * Water is positive up to the chest. A solid layer extends up to the shank.
 */
export function admitDepth(
  medium: NonNullable<IAutoMovieMotionHumanMedium.IWalkParams["medium"]>,
  measure: IHumanMediumWalkMeasure,
): void {
  const { depth } = medium;
  if (medium.kind !== "water") {
    AutoMovieMotionHumanRefusal.Bound.within(
      "medium.depth",
      depth,
      0,
      measure.shank,
      "m",
    );
    return;
  }
  if (depth <= 0 || depth > measure.chestHeight)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "medium.depth",
      value: depth,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: measure.chestHeight,
        unit: "m",
      },
      reason: "water deeper than the chest is swum, not waded",
      fix: "swim (HumanWater) or wade shallower water",
    });
}
