import { MAXIMUM_TRAIL_PATHS } from "./MAXIMUM_TRAIL_PATHS";
import { MAXIMUM_TRAIL_TIMES } from "./MAXIMUM_TRAIL_TIMES";

/**
 * Most trail rows a stored still may carry: every admitted time of every path
 * in a segment of its own.
 */
export const MAXIMUM_TRAIL_SEGMENTS: number =
  MAXIMUM_TRAIL_TIMES * MAXIMUM_TRAIL_PATHS;
