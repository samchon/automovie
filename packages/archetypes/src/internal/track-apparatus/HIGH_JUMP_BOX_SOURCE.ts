import type { IAutoMovieModelSource } from "@automovie/interface";

import { noted } from "../authored-measures/noted";
import { HIGH_JUMP_WA_SOURCE } from "./HIGH_JUMP_WA_SOURCE";

/**
 * The pole vault box, read.
 */
export const HIGH_JUMP_BOX_SOURCE: IAutoMovieModelSource = noted(
  HIGH_JUMP_WA_SOURCE,
  "Technical Rule 28.8 and Figure (a) TR28: 1.00 m along the inside of the bottom, 1.08 m at runway level, 0.60 m wide at the front tapering to 0.15 m at the bottom of the stop board, 0.408 m wide at the stop board's top, its foot 0.20 m below the runway, each within 0.01 m",
);
