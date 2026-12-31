import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeLantern } from "../../../../templates/props/AutoMovieArchetypeLantern";
import { LIGHT_AUTHORED } from "../practical-lighting/LIGHT_AUTHORED";
import { LIGHT_LANTERN } from "../practical-lighting/LIGHT_LANTERN";

const { INCH, POUND } = AutoMovieArchetypeUnits;

const metres = (value: number): IAutoMovieModelValue =>
  AutoMovieArchetypeDraw.value("m", value, LIGHT_LANTERN);
const kilograms = (value: number): IAutoMovieModelValue =>
  AutoMovieArchetypeDraw.value("kg", value, LIGHT_LANTERN);
const estimated = (value: number): IAutoMovieModelValue =>
  AutoMovieArchetypeDraw.value("m", value, LIGHT_AUTHORED);

/** Published dimensions of the Dietz #20 Junior lantern, metres and kilograms. */
export const LANTERN_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeLantern.Dimension, IAutoMovieModelValue>>
> = {
  overall: metres(12 * INCH),
  bail: metres(16 * INCH),
  base: metres((5 + 1 / 4) * INCH),
  height: metres((5 + 1 / 2) * INCH),
  shade: metres((2 + 13 / 16) * INCH),
  crown: metres((2 + 3 / 8) * INCH),
  mass: kilograms(2 * POUND),
  wall: estimated(0.002),
};
