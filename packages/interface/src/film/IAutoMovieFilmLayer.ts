import type { IAutoMovieFilmView } from "./IAutoMovieFilmView";

/** A single active occurrence on the output clock. */
export interface IAutoMovieFilmLayer {
  readonly type: "play";
  readonly entryId: string;
  readonly view: IAutoMovieFilmView;
}
