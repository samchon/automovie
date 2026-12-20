import type { IAutoMovieSequenceDisplay } from "@automovie/interface";

import type { IRatio } from "./IRatio";
import type { ISpan } from "./ISpan";

export interface IEdit {
  readonly display: IAutoMovieSequenceDisplay;
  readonly spans: readonly ISpan[];
  readonly count: number;
  readonly boundaries: ReadonlyMap<number, IRatio>;
}
