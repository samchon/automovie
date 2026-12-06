import type { IHumanBodyFitRowsReading } from "../../IHumanBodyFitRowsReading";

/**
 * The row owner's equality builder.
 */
export type Equal = (
  key: string,
  f: (r: IHumanBodyFitRowsReading) => number,
  goal: number,
  coef: number[],
  weight: number,
  upper?: number,
) => void;
