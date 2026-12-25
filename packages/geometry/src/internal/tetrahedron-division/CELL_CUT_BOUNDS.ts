import { CELL_CUT_HEIGHT } from "./CELL_CUT_HEIGHT";

/** The bounds in the order in which they divide. The end of the step is first, because the surface is laid through it anew. */
export const CELL_CUT_BOUNDS: readonly number[] = [
  CELL_CUT_HEIGHT.End,
  CELL_CUT_HEIGHT.First,
  CELL_CUT_HEIGHT.Second,
  CELL_CUT_HEIGHT.Begin,
];
