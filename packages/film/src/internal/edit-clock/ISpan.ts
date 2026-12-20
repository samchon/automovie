import type { IAutoMovieSequenceDisplay } from "@automovie/interface";

import type { IRatio } from "./IRatio";

export interface ISpan {
  readonly entry: IAutoMovieSequenceDisplay.IEntry;
  readonly start: IRatio;
  readonly end: IRatio;
  readonly activeStart: IRatio;
  readonly activeEnd: IRatio;
  readonly origin: IRatio;
  readonly offset: IRatio;
  readonly speed: IRatio;
}
