import type { IAutoMovieProficiency } from "@automovie/interface";

/** What makes one throw of a performer miss its aim. Without a seed or a skill it does not miss. */
export interface IThrower {
  readonly seed?: string | number;
  readonly skill?: IAutoMovieProficiency;
}
