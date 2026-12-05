import type { AutoMovieMotionHumanChannel } from "@automovie/interface";

/**
 * What of a planned motion lies over a base, and when.
 */
export interface IHumanPlanOver {
  /** Its name, apart from every other part's. */
  name: string;

  /** The channels it writes. */
  channels: readonly AutoMovieMotionHumanChannel[];

  /** The action second it starts to write. */
  start: number;

  /** The action second it stops. */
  end: number;
}
