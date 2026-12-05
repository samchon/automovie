import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeWheelchair } from "../../vehicles/AutoMovieArchetypeWheelchair";
import { WHEELCHAIR_SHEET } from "../mobility-aid-geometry/WHEELCHAIR_SHEET";

/**
 * The ranges one model's row states inside it: the footrest's reach, and the
 * overall length where a row gives one.
 *
 * @param kind The kind.
 * @param model The model's name.
 * @returns The bands.
 */
export function rangesWheelchairRecipe(
  kind: AutoMovieArchetypeWheelchair.Kind,
  model: AutoMovieArchetypeWheelchair.Model,
): Readonly<
  Partial<
    Record<AutoMovieArchetypeWheelchair.Dimension, IAutoMovieArchetypeBand>
  >
> {
  const r: WHEELCHAIR_SHEET.IRow = WHEELCHAIR_SHEET.ROWS[kind].find(
    (row: WHEELCHAIR_SHEET.IRow): boolean =>
      model.startsWith(`${row.series}-`) && model.endsWith(`-${row.caster}`),
  )!;
  return {
    footDrop: AutoMovieArchetypeBand.metres(
      r.foot[0] * AutoMovieArchetypeUnits.MILLIMETRE,
      r.foot[1] * AutoMovieArchetypeUnits.MILLIMETRE,
      `${WHEELCHAIR_SHEET.SOURCE}: footrest to seat distance, ${model}`,
    ),
    ...(r.length[0] === r.length[1]
      ? {}
      : {
          length: AutoMovieArchetypeBand.metres(
            r.length[0] * AutoMovieArchetypeUnits.MILLIMETRE,
            r.length[1] * AutoMovieArchetypeUnits.MILLIMETRE,
            `${WHEELCHAIR_SHEET.SOURCE}: overall length with legrest, ${model}`,
          ),
        }),
  };
}
