import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeWheelchair } from "../../../../templates/vehicles/AutoMovieArchetypeWheelchair";
import type { IWheelchairSheetRow } from "../mobility-aid-geometry/IWheelchairSheetRow";
import { WHEELCHAIR_SHEET_ROWS } from "../mobility-aid-geometry/WHEELCHAIR_SHEET_ROWS";

/**
 * Every published model row of a wheelchair kind as its dimensions.
 *
 * @param kind The wheelchair kind whose sheet rows are read.
 * @param wheel The drive wheel diameter, inches.
 * @returns Dimensions keyed by `series-seat-caster`, metres and kilograms.
 */
export function modelsWheelchairRecipe(
  kind: AutoMovieArchetypeWheelchair.Kind,
  wheel: number,
): Readonly<
  Record<
    string,
    Readonly<Partial<Record<AutoMovieArchetypeWheelchair.Dimension, number>>>
  >
> {
  const out: Record<
    string,
    Partial<Record<AutoMovieArchetypeWheelchair.Dimension, number>>
  > = {};
  const rows: readonly IWheelchairSheetRow[] = WHEELCHAIR_SHEET_ROWS[kind];
  for (const r of rows)
    for (const [seat, width, mass] of r.widths)
      out[`${r.series}-${seat}-${r.caster}`] = {
        seatWidth: seat * AutoMovieArchetypeUnits.MILLIMETRE,
        seatDepth: r.depth * AutoMovieArchetypeUnits.MILLIMETRE,
        seatHeight: r.edge * AutoMovieArchetypeUnits.MILLIMETRE,
        backHeight: r.back * AutoMovieArchetypeUnits.MILLIMETRE,
        backAngle: r.angle,
        armHeight: r.arm * AutoMovieArchetypeUnits.MILLIMETRE,
        wheelDiameter: wheel * AutoMovieArchetypeUnits.INCH,
        casterDiameter: r.caster * AutoMovieArchetypeUnits.INCH,
        width: width * AutoMovieArchetypeUnits.MILLIMETRE,
        height: r.height * AutoMovieArchetypeUnits.MILLIMETRE,
        mass,
        ...(r.length[0] === r.length[1]
          ? { length: r.length[0] * AutoMovieArchetypeUnits.MILLIMETRE }
          : {}),
      };
  return out;
}
