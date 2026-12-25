import type { IAutoMovieModelChoice } from "@automovie/interface";

import type { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { foreignLimits } from "../authored-measures/foreignLimits";
import { WORN_PROP_DRAW_UNITS } from "../wearable-geometry/WORN_PROP_DRAW_UNITS";
import { HAT_STYLES } from "./HAT_STYLES";

/**
 * The style of a hat as a choice of its draw, so a style that no hat has and a
 * size that the chosen style lacks are reported by name.
 *
 * @param style The author's style.
 * @param own Every size of that style.
 */
export function hatStyleChoice(
  style: AutoMovieArchetypeHat.Style,
  own: readonly Dimension[],
): IAutoMovieModelChoice<Dimension> {
  const lacking = {
    limits: foreignLimits<Dimension>(
      WORN_PROP_DRAW_UNITS,
      own,
      Object.keys(WORN_PROP_DRAW_UNITS) as Dimension[],
      `A ${style} has no such size.`,
    ),
  };
  return {
    value: style,
    options: Object.fromEntries(
      HAT_STYLES.map((name) => [name, name === style ? {} : lacking]),
    ),
  };
}

type Dimension = AutoMovieArchetypeHat.Dimension;
