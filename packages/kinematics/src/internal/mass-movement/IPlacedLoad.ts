import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILevelContact } from "./ILevelContact";

/** What one contact bears at a second. */
export interface IPlacedLoad {
  readonly contact: ILevelContact;

  /** Its part of the whole force. */
  readonly part: number;

  /** Change of that part per second. */
  readonly rate: number;

  /** Where it presses, metres, and the change of that place, metres per second. */
  readonly point: IAutoMovieVector3;
  readonly slide: IAutoMovieVector3;
}
