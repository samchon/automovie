import type { IAutoMovieModelSource } from "@automovie/interface";

import { noted } from "../authored-measures/noted";
import { HIGH_JUMP_WA_SOURCE } from "./HIGH_JUMP_WA_SOURCE";

/**
 * The crossbar's section, read in the World Athletics rule.
 */
export const HIGH_JUMP_BAR_SOURCE: IAutoMovieModelSource = noted(
  HIGH_JUMP_WA_SOURCE,
  "Technical Rule 26.7: the circular part of the crossbar 30 mm +/- 1 mm across, two end pieces 30 to 35 mm wide and 0.15 to 0.20 m long with a flat face no higher than the bar's middle, the bar at most 2 kg, or 2.25 kg in the pole vault",
);
