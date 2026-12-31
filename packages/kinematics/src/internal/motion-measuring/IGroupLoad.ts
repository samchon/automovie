import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWrench } from "./IWrench";
import type { IWrenchSpread } from "./IWrenchSpread";

/** What has to act on some bodies about their common centre. */
export interface IGroupLoad {
  /** Kilograms. */
  readonly mass: number;
  readonly centre: IAutoMovieVector3;
  readonly whole: IWrench;

  /** How far it can be from there over the span of the links. Zeros where they were read at one second. */
  readonly spread: IWrenchSpread;
}
