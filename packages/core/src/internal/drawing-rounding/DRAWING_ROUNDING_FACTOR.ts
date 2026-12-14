import { powBinary64 } from "../binary64/binary64Operations";
import { DRAWING_DECIMALS } from "./DRAWING_DECIMALS";

/*
 * `10 ^ AutoMovieCoreDrawingDecimals`, the grid's steps per metre.
 */
export const DRAWING_ROUNDING_FACTOR: number = powBinary64(
  10,
  DRAWING_DECIMALS,
);
