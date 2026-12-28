import type { IPlayedOpeningRest } from "./IPlayedOpeningRest";

/** What stands in the way at one opening while a scene is played. */
export interface IPlayedOpening {
  /** Path of the opening. */
  readonly path: readonly string[];

  /** Id of the body that stands for the model of the opening, or `null` while that rests. */
  readonly body: string | null;

  /** What rests there and has a solid. */
  readonly rests: readonly IPlayedOpeningRest[];
}
