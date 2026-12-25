import type { IAutoMovieModelSource } from "@automovie/interface";

import { together } from "../authored-measures/together";
import { ADA_RANGES } from "../building-access/ADA_RANGES";

/**
 * The call button's height read.
 */
export const ELEVATOR_CALL_SOURCE: IAutoMovieModelSource = together(
  {
  type: "web",
  title: "2010 ADA Standards 407.2.1.1",
  address: "https://www.access-board.gov/ada/chapter/ch04/",
  reads: 'call buttons "located within one of the reach ranges specified in 308", measured to the centreline of the highest operable part',
},
  ADA_RANGES.reach.source,
);
