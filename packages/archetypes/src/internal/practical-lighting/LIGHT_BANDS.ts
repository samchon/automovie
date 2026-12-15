import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeLight } from "../../props/household/AutoMovieArchetypeLight";
import { LIGHT_FLOOR_LAMP } from "./LIGHT_FLOOR_LAMP";
import { LIGHT_LANTERN } from "./LIGHT_LANTERN";
import { LIGHT_PENDANT } from "./LIGHT_PENDANT";
import { LIGHT_POWER } from "./LIGHT_POWER";
import { LIGHT_TABLE_LAMP } from "./LIGHT_TABLE_LAMP";
import { LIGHT_TAPER } from "./LIGHT_TAPER";
import { LIGHT_TORCH } from "./LIGHT_TORCH";

/**
 * The band of each free dimension of `createLight`, by kind, with the sources
 * they are read at: kept apart from the producer so each file stays within its
 * size.
 */
export const LIGHT_BANDS: Readonly<
  Record<
    AutoMovieArchetypeLight.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeLight.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  candle: {
    length: AutoMovieArchetypeBand.metres(
      0.25,
      0.26,
      LIGHT_TAPER,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.022,
      0.022,
      LIGHT_TAPER,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.0645,
      0.0645,
      LIGHT_TAPER,
      true,
    ),
  },
  fireTorch: {
    length: AutoMovieArchetypeBand.metres(
      16 * AutoMovieArchetypeUnits.INCH,
      24 * AutoMovieArchetypeUnits.INCH,
      LIGHT_TORCH,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.03,
      0.04,
      LIGHT_POWER,
      true,
    ),
    headDiameter: AutoMovieArchetypeBand.metres(
      0.065,
      0.065,
      LIGHT_TORCH,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.205,
      0.265,
      LIGHT_TORCH,
      true,
    ),
  },
  pendant: {
    height: AutoMovieArchetypeBand.metres(
      11 * AutoMovieArchetypeUnits.INCH,
      11 * AutoMovieArchetypeUnits.INCH,
      LIGHT_PENDANT,
    ),
    shade: AutoMovieArchetypeBand.metres(
      15 * AutoMovieArchetypeUnits.INCH,
      15 * AutoMovieArchetypeUnits.INCH,
      LIGHT_PENDANT,
    ),
    cord: AutoMovieArchetypeBand.metres(
      4 * AutoMovieArchetypeUnits.FOOT + 11 * AutoMovieArchetypeUnits.INCH,
      4 * AutoMovieArchetypeUnits.FOOT + 11 * AutoMovieArchetypeUnits.INCH,
      LIGHT_PENDANT,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.35,
      1.37,
      LIGHT_PENDANT,
      true,
    ),
  },
  tableLamp: {
    overall: AutoMovieArchetypeBand.metres(
      0.41,
      0.41,
      LIGHT_TABLE_LAMP,
    ),
    stem: AutoMovieArchetypeBand.metres(0.3, 0.3, LIGHT_TABLE_LAMP),
    base: AutoMovieArchetypeBand.metres(0.15, 0.15, LIGHT_TABLE_LAMP),
    height: AutoMovieArchetypeBand.metres(0.15, 0.15, LIGHT_TABLE_LAMP),
    shade: AutoMovieArchetypeBand.metres(0.19, 0.19, LIGHT_TABLE_LAMP),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.62 + 0.19,
      0.62 + 0.19,
      `${LIGHT_TABLE_LAMP}: the base's and the shade's net weights together`,
      true,
    ),
  },
  floorLamp: {
    overall: AutoMovieArchetypeBand.metres(
      1.53,
      1.53,
      LIGHT_FLOOR_LAMP,
    ),
    stem: AutoMovieArchetypeBand.metres(1.3, 1.3, LIGHT_FLOOR_LAMP),
    base: AutoMovieArchetypeBand.metres(0.29, 0.29, LIGHT_FLOOR_LAMP),
    height: AutoMovieArchetypeBand.metres(0.31, 0.31, LIGHT_FLOOR_LAMP),
    shade: AutoMovieArchetypeBand.metres(0.42, 0.42, LIGHT_FLOOR_LAMP),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      3.06 + 0.49,
      3.06 + 0.49,
      `${LIGHT_FLOOR_LAMP}: the base's and the shade's net weights together`,
    ),
  },
  lantern: {
    overall: AutoMovieArchetypeBand.metres(
      12 * AutoMovieArchetypeUnits.INCH,
      12 * AutoMovieArchetypeUnits.INCH,
      LIGHT_LANTERN,
    ),
    bail: AutoMovieArchetypeBand.metres(
      16 * AutoMovieArchetypeUnits.INCH,
      16 * AutoMovieArchetypeUnits.INCH,
      LIGHT_LANTERN,
    ),
    base: AutoMovieArchetypeBand.metres(
      (5 + 1 / 4) * AutoMovieArchetypeUnits.INCH,
      (5 + 1 / 4) * AutoMovieArchetypeUnits.INCH,
      LIGHT_LANTERN,
    ),
    height: AutoMovieArchetypeBand.metres(
      (5 + 1 / 2) * AutoMovieArchetypeUnits.INCH,
      (5 + 1 / 2) * AutoMovieArchetypeUnits.INCH,
      LIGHT_LANTERN,
    ),
    shade: AutoMovieArchetypeBand.metres(
      (2 + 13 / 16) * AutoMovieArchetypeUnits.INCH,
      (2 + 13 / 16) * AutoMovieArchetypeUnits.INCH,
      LIGHT_LANTERN,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      2 * AutoMovieArchetypeUnits.POUND,
      2 * AutoMovieArchetypeUnits.POUND,
      LIGHT_LANTERN,
    ),
  },
};
