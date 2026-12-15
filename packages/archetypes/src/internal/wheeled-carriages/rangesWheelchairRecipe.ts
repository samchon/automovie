import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeWheelchair } from "../../vehicles/land/AutoMovieArchetypeWheelchair";
import type { IWheelchairSheetRow } from "../mobility-aid-geometry/IWheelchairSheetRow";
import { WHEELCHAIR_SHEET_ROWS } from "../mobility-aid-geometry/WHEELCHAIR_SHEET_ROWS";
import { WHEELCHAIR_SHEET_SOURCE } from "../mobility-aid-geometry/WHEELCHAIR_SHEET_SOURCE";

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
  const r: IWheelchairSheetRow = WHEELCHAIR_SHEET_ROWS[kind].find(
    (row: IWheelchairSheetRow): boolean =>
      model.startsWith(`${row.series}-`) && model.endsWith(`-${row.caster}`),
  )!;
  return {
    footDrop: AutoMovieArchetypeBand.metres(
      r.foot[0] * AutoMovieArchetypeUnits.MILLIMETRE,
      r.foot[1] * AutoMovieArchetypeUnits.MILLIMETRE,
      `${WHEELCHAIR_SHEET_SOURCE}: footrest to seat distance, ${model}`,
    ),
    ...(r.length[0] === r.length[1]
      ? {}
      : {
          length: AutoMovieArchetypeBand.metres(
            r.length[0] * AutoMovieArchetypeUnits.MILLIMETRE,
            r.length[1] * AutoMovieArchetypeUnits.MILLIMETRE,
            `${WHEELCHAIR_SHEET_SOURCE}: overall length with legrest, ${model}`,
          ),
        }),
  };
}
