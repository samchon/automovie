import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IOneFootWindow } from "./IOneFootWindow";

/** A one-foot support that pushes off its ball. */
export interface IOneFootPush extends IOneFootWindow {
  pivot: number;
  depth: number;
  heel: number;
  velocity: IAutoMovieVector3;
}
