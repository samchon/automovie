import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeWheelchair } from "../../vehicles/AutoMovieArchetypeWheelchair";
import { WHEELCHAIR_SHEET } from "../../vehicles/constants/WHEELCHAIR_SHEET";

/*
 * The recipe values AutoMovieArchetypeWheelchair publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace WheelchairRecipe {
  /* Every kind. */
  export const KINDS: readonly AutoMovieArchetypeWheelchair.Kind[] = [
    "selfPropelled",
    "transport",
  ];

  /*
   * A footplate's fore-and-aft depth as drawn, metres: a construction estimate
   * no act reads, the plate's `pedal` affordance stating no depth.
   */
  export const PLATE: number = 0.13;

  /*
   * The seat plane's tilt from level, degrees: 6 on every model of the maker's
   * sheet (Karma Medical 2025 manual wheelchair specification, p. 66).
   */
  export const SEAT_PLANE: number = 6;

  /*
   * A handrim's diameter, metres: the 540 mm bead-seat size of a 24-inch
   * wheelchair wheel, the code handrims are sold under (New Mobility's handrim
   * guide, https://newmobility.com/gear-guide-handrims), seen in search results
   * only; provisional.
   */
  export const RIM: number = 0.54;

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeWheelchair.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    seatWidth: "m",
    seatDepth: "m",
    seatHeight: "m",
    backHeight: "m",
    backAngle: "degrees",
    armHeight: "m",
    footDrop: "m",
    wheelDiameter: "m",
    casterDiameter: "m",
    length: "m",
    width: "m",
    height: "m",
    mass: "kg",
  };

  /*
   * Each kind's read models whole, from `WHEELCHAIR_SHEET.ROWS`: every figure a
   * row gives for one seat width, converted to metres. The table is generated
   * from the sheet, so its keys are the names `IKindModels` lists.
   */
  export const MODELS: Readonly<
    Record<
      AutoMovieArchetypeWheelchair.Kind,
      Readonly<
        Record<
          string,
          Readonly<
            Partial<Record<AutoMovieArchetypeWheelchair.Dimension, number>>
          >
        >
      >
    >
  > = {
    selfPropelled: models("selfPropelled", 24),
    transport: models("transport", 14),
  };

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
