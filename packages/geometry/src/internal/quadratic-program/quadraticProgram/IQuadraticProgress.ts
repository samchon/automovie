import type { IAutoMovieMeasureQuadraticState } from "../../../math/algebra/IAutoMovieMeasureQuadraticState";


/** Termination reads only scalar diagnostics when restoring the old iterate. */
export type IQuadraticProgress = Omit<
  IAutoMovieMeasureQuadraticState.IResult,
  "rx" | "rz"
>;
