import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeLight } from "../../models/props/household/AutoMovieArchetypeLight";
import { LIGHT_AUTHORED } from "./LIGHT_AUTHORED";
import { LIGHT_FLOOR_LAMP } from "./LIGHT_FLOOR_LAMP";
import { LIGHT_LANTERN } from "./LIGHT_LANTERN";
import { LIGHT_PENDANT } from "./LIGHT_PENDANT";
import { LIGHT_TABLE_LAMP } from "./LIGHT_TABLE_LAMP";

const { FOOT, INCH, POUND } = AutoMovieArchetypeUnits;

/** One figure of a product, metres. */
const metres = (value: number, source: string): IAutoMovieModelBand =>
  AutoMovieArchetypeBand.metres(value, value, source);

/** One figure of a product, kilograms. */
const kilograms = (value: number, source: string): IAutoMovieModelBand =>
  AutoMovieArchetypeBand.of("kg", value, value, source);

/** One size no maker gives, chosen for this product, metres. */
const authored = (value: number): IAutoMovieModelBand =>
  AutoMovieArchetypeBand.metres(value, value, LIGHT_AUTHORED, true);

/**
 * The figures of the published product of each kind, which its `specimen` size
 * replaces by the author's. A kind without a product has none.
 */
export const LIGHT_BANDS: Readonly<
  Record<
    AutoMovieArchetypeLight.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeLight.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  candle: {},
  fireTorch: {},
  pendant: {
    height: metres(11 * INCH, LIGHT_PENDANT),
    shade: metres(15 * INCH, LIGHT_PENDANT),
    cord: metres(4 * FOOT + 11 * INCH, LIGHT_PENDANT),
    wire: authored(0.006),
    wall: authored(0.001),
    sway: AutoMovieArchetypeBand.of("degrees", 60, 60, LIGHT_AUTHORED, true),
  },
  tableLamp: {
    overall: metres(0.41, LIGHT_TABLE_LAMP),
    stem: metres(0.3, LIGHT_TABLE_LAMP),
    base: metres(0.15, LIGHT_TABLE_LAMP),
    height: metres(0.15, LIGHT_TABLE_LAMP),
    shade: metres(0.19, LIGHT_TABLE_LAMP),
    shadeMass: AutoMovieArchetypeBand.of("kg", 0.19, 0.19, LIGHT_TABLE_LAMP, true),
    plate: authored(0.015),
    post: authored(0.012),
    wall: authored(0.001),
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
      `${LIGHT_FLOOR_LAMP}: the base's and the shade's net weights together`,
    ),
    plate: authored(0.029),
    post: authored(0.0232),
    wall: authored(0.001),
  },
  lantern: {
    overall: metres(12 * INCH, LIGHT_LANTERN),
    bail: metres(16 * INCH, LIGHT_LANTERN),
    base: metres((5 + 1 / 4) * INCH, LIGHT_LANTERN),
    height: metres((5 + 1 / 2) * INCH, LIGHT_LANTERN),
    shade: metres((2 + 13 / 16) * INCH, LIGHT_LANTERN),
    crown: metres((2 + 3 / 8) * INCH, LIGHT_LANTERN),
    mass: kilograms(2 * POUND, LIGHT_LANTERN),
    wall: authored(0.002),
  },
};
