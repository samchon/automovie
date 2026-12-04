import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeWheelchair } from "../../../vehicles/AutoMovieArchetypeWheelchair";
import { WHEELCHAIR_SHEET } from "../../../vehicles/constants/WHEELCHAIR_SHEET";

function models(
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
  for (const r of WHEELCHAIR_SHEET.ROWS[kind])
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

export { models as wheelchairRecipeModels };
