import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { controlLeverRow } from "./controlLeverRow";

/**
 * Ball levers by length, millimetres and grams as `controlLeverRow` takes them.
 *
 * @reference Elesa+Ganter, DIN 6337 ball levers, type L,
 *   https://www.elesa-ganter.com/siteassets/PDF/EN/DIN%206337.pdf: the length
 *   l1, the knob d5, the arm d6, the hub d3 and b, and the weight of each row.
 */
export const CONTROL_LEVERS: Readonly<
  Record<
    AutoMovieArchetypeControl.Lever,
    Readonly<Partial<Record<AutoMovieArchetypeControl.Dimension, number>>>
  >
> = {
  "63": controlLeverRow(63, 20, 8, 16, 12, 32),
  "80": controlLeverRow(80, 20, 9, 20, 14.5, 53),
  "100": controlLeverRow(100, 25, 11, 25, 18.5, 100),
  "125": controlLeverRow(125, 32, 15, 32, 24, 216),
  "160": controlLeverRow(160, 40, 18, 40, 30, 415),
};
