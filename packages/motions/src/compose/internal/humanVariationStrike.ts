import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { HUMAN_VARIATION_ACROSS } from "../../internal/seeded-variation/HUMAN_VARIATION_ACROSS";
import { HUMAN_VARIATION_DRAW_TRUNCATE } from "../../internal/seeded-variation/HUMAN_VARIATION_DRAW_TRUNCATE";
import { HUMAN_VARIATION_SPREADS } from "../../internal/seeded-variation/HUMAN_VARIATION_SPREADS";
import { humanVariationDrawDisc } from "./humanVariationDrawDisc";
import { humanVariationDrawQuantity } from "./humanVariationDrawQuantity";

/*
 * The tangent offset of no variation: the region's own point.
 */
const HUMAN_VARIATION_CENTRE: IAutoMovieMotionHumanVariation.ITangent = {
  up: 0,
  out: 0,
};

/*
 * A strike point's tangent offset within its region.
 *
 * The offset is in metres on the region's tangent plane. Its spread is
 * `sqrt((q r)^2 + (a scatter)^2)`: `q` is `SPREADS.strike`, `r` the region's
 * radius, and `a` is 1 along the weapon's travel on the plane and `ACROSS`
 * across it. The offset is drawn on a disc of `TRUNCATE` spreads and its
 * bound is `r`, so the point stays in its region.
 * Parameter source: The striker's variation; absent, `CENTRE` is returned.
 * Parameter key: The slot key.
 * Parameter props: The radius, the scatter and the travel.
 * Returns: The offset from the region's point.
 */
export function humanVariationStrike(
  source: IAutoMovieMotionHumanVariation.ISource | undefined,
  key: string,
  props: IAutoMovieMotionHumanVariation.IStrike,
): IAutoMovieMotionHumanVariation.ITangent {
  if (source === undefined || props.radius <= 0) return HUMAN_VARIATION_CENTRE;
  const intent: number =
    humanVariationDrawQuantity(
      source,
      "path",
      HUMAN_VARIATION_SPREADS.strike,
    ) * props.radius;
  const length: number = Math.hypot(
    props.along?.up ?? 0,
    props.along?.out ?? 0,
  );
  const along: IAutoMovieMotionHumanVariation.ITangent =
    length > 1e-9
      ? { up: props.along!.up / length, out: props.along!.out / length }
      : { up: 1, out: 0 };
  const spreads: [number, number] = [
    source.variation *
      Math.hypot(intent, (length > 1e-9 ? 1 : HUMAN_VARIATION_ACROSS) * props.scatter),
    source.variation * Math.hypot(intent, HUMAN_VARIATION_ACROSS * props.scatter),
  ];
  const shrink: number = Math.min(
    1,
    props.radius /
      (HUMAN_VARIATION_DRAW_TRUNCATE * Math.max(...spreads)),
  );
  const [a, b] = humanVariationDrawDisc(source.series(key));
  const first: number = shrink * spreads[0] * a;
  const second: number = shrink * spreads[1] * b;
  return {
    up: along.up * first - along.out * second,
    out: along.out * first + along.up * second,
  };
}
