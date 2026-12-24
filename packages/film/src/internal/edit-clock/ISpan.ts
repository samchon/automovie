import type {
  IAutoMovieEditorialMarker,
  IAutoMovieSequenceDisplay,
} from "@automovie/interface";

import type { IRatio } from "./IRatio";

export interface ISpan {
  /** Position among the declared entries, or among the declared clips of its layer. */
  readonly index: number;
  readonly markers?: readonly IAutoMovieEditorialMarker[];
  readonly entry: IAutoMovieSequenceDisplay.IEntry;
  readonly start: IRatio;
  readonly end: IRatio;
  readonly activeStart: IRatio;
  readonly activeEnd: IRatio;
  readonly origin: IRatio;
  readonly offset: IRatio;
  readonly speed: IRatio;
}
