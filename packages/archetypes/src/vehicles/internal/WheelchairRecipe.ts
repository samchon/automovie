import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeWheelchair } from "../AutoMovieArchetypeWheelchair";
import { WHEELCHAIR_SHEET } from "../constants/WHEELCHAIR_SHEET";

/*
 * The recipe values AutoMovieArchetypeWheelchair publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace WheelchairRecipe {
  /*
   * The ranges one model's row states inside it: the footrest's reach, and the
   * overall length where a row gives one.
   *
   * @param kind The kind.
   * @param model The model's name.
   * @returns The bands.
   */
  export function ranges(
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

  export function models(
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
}
