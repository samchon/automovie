import type { AutoMovieStagingUnit } from "@automovie/interface";

import type { IAskedRange } from "./IAskedRange";
import type { ISolidGap } from "./ISolidGap";
import type { StatementAsk } from "./StatementAsk";

/** One number of a statement on a pose, with what is asked of it. */
export interface IComparedRow {
  /** Its name in a report, or `null` for the whole statement. */
  readonly part: string | null;

  /** The particular key, even if another share has the same name or value. */
  readonly key?: Extract<StatementAsk, { type: "values" }>["values"][number];

  /** Number of the pair of solids whose distance it is, or -1. */
  readonly pair: number;

  /** The value of the pose. */
  readonly value: number;

  /** Geometric limits on the value when the volume law returns an enclosure. */
  readonly volume?: readonly [number, number];

  /** Signed gap enclosure for a distance row, including the rounding correction. */
  readonly reading?: ISolidGap["reading"];

  /** Its unit. */
  readonly unit: AutoMovieStagingUnit;

  /** What is asked of it. */
  readonly asked: IAskedRange;

  /** Greatest error that counts as met. */
  readonly tolerance: number;

  /** Its change with each unknown, and last its change per second while none moves. */
  readonly change: Float64Array;

  /** Scene columns that may contribute, including the drift when present. */
  readonly active?: readonly number[];

  /**
   * The change along a step of the unknowns, each in its unit, for a value whose law has a corner
   * where it is read. Absent, it is `change` for every step.
   */
  readonly along?: (step: Float64Array) => Float64Array;

  /** Whether that last number is known. */
  readonly drifts: boolean;
}
