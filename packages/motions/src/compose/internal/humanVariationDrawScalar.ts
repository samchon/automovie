import type {
  IAutoMovieMotionHumanVariation,
  IAutoMovieProficiency,
} from "@automovie/interface";

import { HUMAN_VARIATION_DRAW_TRUNCATE } from "../../internal/seeded-variation/HUMAN_VARIATION_DRAW_TRUNCATE";
import { humanVariationDrawQuantity } from "./humanVariationDrawQuantity";
import { prepareHumanVariationDrawNormals } from "../../internal/seeded-variation/prepareHumanVariationDrawNormals";

/*
 * A one-component offset: a truncated normal draw times the spread, the
 * spread shrunk until `TRUNCATE` spreads fit the bound.
 * Parameter source: The action's variation.
 * Parameter key: The slot key.
 * Parameter axis: The skill axis the spread is read on.
 * Parameter spread: The spread's novice and elite values.
 * Parameter scale: A factor on the spread: 1 for an absolute offset, the value
 * for a relative one.
 * Parameter bound: The largest size of the offset.
 * Returns: The offset, in the spread's unit; 0 with no spread or no room.
 */
export function humanVariationDrawScalar(
  source: IAutoMovieMotionHumanVariation.ISource,
  key: string,
  axis: IAutoMovieProficiency.Axis,
  spread: readonly [number, number],
  scale: number,
  bound: number,
): number {
  const sigma: number =
    source.variation * scale * humanVariationDrawQuantity(source, axis, spread);
  if (sigma <= 0 || bound <= 0) return 0;
  return (
    Math.min(1, bound / (HUMAN_VARIATION_DRAW_TRUNCATE * sigma)) *
    sigma *
    NORMALS(source.series(key))[0]!
  );
}

/*
 * The one normal value of an offset.
 */
const NORMALS: ReturnType<typeof prepareHumanVariationDrawNormals> =
  prepareHumanVariationDrawNormals(1);
