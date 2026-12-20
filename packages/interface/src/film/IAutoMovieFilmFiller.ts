import type { IAutoMovieColor } from "../color";

/** A picture without a shot, source clock, performance or take anchor. */
export interface IAutoMovieFilmFiller {
  readonly type: "gap";
  readonly entryId: string;
  readonly filler: Readonly<IAutoMovieColor>;
}
