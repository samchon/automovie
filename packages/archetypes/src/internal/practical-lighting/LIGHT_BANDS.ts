import type {
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeLight } from "../../models/props/household/AutoMovieArchetypeLight";
import { noted } from "../authored-measures/noted";
import { LIGHT_AUTHORED } from "./LIGHT_AUTHORED";
import { LIGHT_FLOOR_LAMP } from "./LIGHT_FLOOR_LAMP";
import { LIGHT_LANTERN } from "./LIGHT_LANTERN";
import { LIGHT_PENDANT } from "./LIGHT_PENDANT";
import { LIGHT_TABLE_LAMP } from "./LIGHT_TABLE_LAMP";

const { FOOT, INCH, POUND } = AutoMovieArchetypeUnits;

/** One figure of a product, metres. */
const metres = (
  value: number,
  source: IAutoMovieModelSource,
): IAutoMovieModelValue =>
  AutoMovieArchetypeBand.value("m", value, source);

/** One figure of a product, kilograms. */
const kilograms = (
  value: number,
  source: IAutoMovieModelSource,
): IAutoMovieModelValue =>
  AutoMovieArchetypeBand.value("kg", value, source);

/** One size that no maker gives, estimated for this product, metres. */
const estimated = (value: number): IAutoMovieModelValue =>
  AutoMovieArchetypeBand.value("m", value, LIGHT_AUTHORED);

/**
 * The figures of the published product of each kind, which its `specimen` size
 * replaces by the author's. A kind without a product has none.
 */
export const LIGHT_BANDS: Readonly<
  Record<
    AutoMovieArchetypeLight.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeLight.Dimension, IAutoMovieModelValue>>
    >
  >
> = {
  candle: {},
  fireTorch: {},
  pendant: {
    height: metres(11 * INCH, LIGHT_PENDANT),
    shade: metres(15 * INCH, LIGHT_PENDANT),
    cord: metres(4 * FOOT + 11 * INCH, LIGHT_PENDANT),
    wire: estimated(0.006),
    wall: estimated(0.001),
  },
  tableLamp: {
    overall: metres(0.41, LIGHT_TABLE_LAMP),
    stem: metres(0.3, LIGHT_TABLE_LAMP),
    base: metres(0.15, LIGHT_TABLE_LAMP),
    height: metres(0.15, LIGHT_TABLE_LAMP),
    shade: metres(0.19, LIGHT_TABLE_LAMP),
    shadeMass: kilograms(0.19, LIGHT_TABLE_LAMP),
    plate: estimated(0.015),
    post: estimated(0.012),
    wall: estimated(0.001),
  },
  floorLamp: {
    overall: metres(1.53, LIGHT_FLOOR_LAMP),
    stem: metres(1.3, LIGHT_FLOOR_LAMP),
    base: metres(0.29, LIGHT_FLOOR_LAMP),
    height: metres(0.31, LIGHT_FLOOR_LAMP),
    shade: metres(0.42, LIGHT_FLOOR_LAMP),
    shadeMass: kilograms(0.49, LIGHT_FLOOR_LAMP),
    mass: kilograms(
      3.06 + 0.49,
      noted(LIGHT_FLOOR_LAMP, "the base's and the shade's net weights together"),
    ),
    plate: estimated(0.029),
    post: estimated(0.0232),
    wall: estimated(0.001),
  },
  lantern: {
    overall: metres(12 * INCH, LIGHT_LANTERN),
    bail: metres(16 * INCH, LIGHT_LANTERN),
    base: metres((5 + 1 / 4) * INCH, LIGHT_LANTERN),
    height: metres((5 + 1 / 2) * INCH, LIGHT_LANTERN),
    shade: metres((2 + 13 / 16) * INCH, LIGHT_LANTERN),
    crown: metres((2 + 3 / 8) * INCH, LIGHT_LANTERN),
    mass: kilograms(2 * POUND, LIGHT_LANTERN),
    wall: estimated(0.002),
  },
};
