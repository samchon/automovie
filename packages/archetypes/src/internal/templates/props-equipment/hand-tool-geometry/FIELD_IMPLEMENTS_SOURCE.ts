import type { IAutoMovieModelSource } from "@automovie/interface";

import { noted } from "../authored-measures/noted";
import { ORDNANCE_MANUAL_1862_SOURCE } from "../firearm-geometry/ORDNANCE_MANUAL_1862_SOURCE";

/**
 * The manual's table of implements, 6-pdr gun column (pp. 138-140), its
 * handspike table (p. 137) and its descriptions (pp. 128-129).
 */
export const FIELD_IMPLEMENTS_SOURCE: IAutoMovieModelSource = noted(
  ORDNANCE_MANUAL_1862_SOURCE,
  "Dimensions and Weights of Implements, pp. 138-139, 6-pdr gun and 12-pdr howitzer column; Worms, p. 140, field; Handspikes, p. 137, trail, for field carriage; implements, pp. 128-129",
);
