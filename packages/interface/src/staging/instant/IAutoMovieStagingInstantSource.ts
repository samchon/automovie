import type { IAutoMovieStagingInstantEvent } from "./IAutoMovieStagingInstantEvent";
import type { IAutoMovieStagingInstantSecond } from "./IAutoMovieStagingInstantSecond";

/** What fixes a moment. */
export type IAutoMovieStagingInstantSource =
  | IAutoMovieStagingInstantSecond
  | IAutoMovieStagingInstantEvent;
