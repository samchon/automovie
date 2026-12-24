import type { IMeasureQuestion } from "../motion-measuring/IMeasureQuestion";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";

/** A prepared measure with the bounds that it has to keep. */
export interface ISourceQuestion {
  readonly source: IMeasureSource;

  /** The bounds, with a tolerance above 0. */
  readonly question: IMeasureQuestion;

  /** How exact it is read where nothing bounds it, in its unit. */
  readonly resolution: number;
}
