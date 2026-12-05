import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import type { IHumanBodyFitRowsReading } from "./IHumanBodyFitRowsReading";

/**
 * A row of a step and the reading it linearises.
 */
export interface IHumanBodyFitRowsRead {
  /**
   * The row.
   */
  row: IAutoMovieMotionHumanQuadraticProgram.IRow;

  /**
   * The row's actual scalar reading, metres or radians, evaluated on the same
   * body quantities that its builder linearised.
   */
  f: (r: IHumanBodyFitRowsReading) => number;
}
