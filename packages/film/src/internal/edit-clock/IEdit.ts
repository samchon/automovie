import type { IAutoMovieSequenceDisplay } from "@automovie/interface";

import type { ISpan } from "./ISpan";

export interface IEdit {
  readonly display: IAutoMovieSequenceDisplay;
  readonly spans: readonly ISpan[];
  readonly count: number;
}
