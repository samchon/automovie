import type { IAutoMovieStagingAdditionCoordinate } from "./IAutoMovieStagingAdditionCoordinate";
import type { IAutoMovieStagingAdditionFrame } from "./IAutoMovieStagingAdditionFrame";

/** What an addition changes. */
export type IAutoMovieStagingAdditionTarget =
  | IAutoMovieStagingAdditionCoordinate
  | IAutoMovieStagingAdditionFrame;
