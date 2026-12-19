import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";
import { controlLeverRow } from "./controlLeverRow";

/**
 * Each lever's figures, the default first, by its length l1 in millimetres:
 * Elesa+Ganter DIN 6337 ball levers, type L, l1 63, 80, 100, 125 and 160 mm
 * with DIN 319 ball knobs d5 20, 20, 25, 32 and 40 mm, arms d6 8, 9, 11, 15
 * and 18 mm, hubs d3 16, 20, 25, 32 and 40 mm across and b 12, 14.5, 18.5, 24
 * and 30 mm along the bore, weighing 32, 53, 100, 216 and 415 g
 * (https://www.elesa-ganter.com/siteassets/PDF/EN/DIN%206337.pdf).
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
