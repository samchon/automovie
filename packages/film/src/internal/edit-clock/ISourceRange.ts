import type { IAutoMovieEditorialMarker } from "@automovie/interface";

import type { IRatio } from "./IRatio";
import type { ISourceEvent } from "./ISourceEvent";

export interface ISourceRange {
  readonly markers?: readonly IAutoMovieEditorialMarker[];
  readonly start: IRatio;
  readonly end: IRatio;
  readonly events: readonly ISourceEvent[];
}
