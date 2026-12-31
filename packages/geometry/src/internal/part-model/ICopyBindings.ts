import type { IAutoMoviePartUse } from "@automovie/interface";

export interface ICopyBindings {
  readonly common: IAutoMoviePartUse;
  overrides?: Map<number, IAutoMoviePartUse>;
}
