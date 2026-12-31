import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeWheelchair } from "../../../../templates/vehicles/AutoMovieArchetypeWheelchair";
import { noted } from "../authored-measures/noted";
import type { IWheelchairSheetRow } from "../mobility-aid-geometry/IWheelchairSheetRow";
import { WHEELCHAIR_SHEET_ROWS } from "../mobility-aid-geometry/WHEELCHAIR_SHEET_ROWS";
import { WHEELCHAIR_SHEET_SOURCE } from "../mobility-aid-geometry/WHEELCHAIR_SHEET_SOURCE";

/**
 * The ranges every published model row of a wheelchair kind states inside it.
 *
 * Each has the footrest's reach, and the overall length where its row gives two.
 *
 * @param kind The wheelchair kind whose sheet rows are read.
 * @returns Bands keyed as `modelsWheelchairRecipe` keys the figures.
 */
export function rangesWheelchairRecipe(
  kind: AutoMovieArchetypeWheelchair.Kind,
): Readonly<
  Record<
    string,
    Readonly<Partial<Record<AutoMovieArchetypeWheelchair.Dimension, IAutoMovieModelBand>>>
  >
> {
  const out: Record<
    string,
    Partial<Record<AutoMovieArchetypeWheelchair.Dimension, IAutoMovieModelBand>>
  > = {};
  const rows: readonly IWheelchairSheetRow[] = WHEELCHAIR_SHEET_ROWS[kind];
  for (const r of rows)
    for (const [seat] of r.widths) {
      const model: string = `${r.series}-${seat}-${r.caster}`;
      out[model] = {
        footDrop: AutoMovieArchetypeDraw.band("m", 
          r.foot[0] * AutoMovieArchetypeUnits.MILLIMETRE,
          r.foot[1] * AutoMovieArchetypeUnits.MILLIMETRE,
          noted(WHEELCHAIR_SHEET_SOURCE, `footrest to seat distance, ${model}`),
        ),
        ...(r.length[0] === r.length[1]
          ? {}
          : {
              length: AutoMovieArchetypeDraw.band("m", 
                r.length[0] * AutoMovieArchetypeUnits.MILLIMETRE,
                r.length[1] * AutoMovieArchetypeUnits.MILLIMETRE,
                noted(
                  WHEELCHAIR_SHEET_SOURCE,
                  `overall length with legrest, ${model}`,
                ),
              ),
            }),
      };
    }
  return out;
}
