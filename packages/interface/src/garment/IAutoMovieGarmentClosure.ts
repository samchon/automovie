import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";

/** Two material vertices that meet at one button or zipper tooth. */
export interface IAutoMovieGarmentClosure {
  readonly id: string;
  readonly left: IAutoMovieGarmentClosure.ISite;
  readonly right: IAutoMovieGarmentClosure.ISite;
}

export namespace IAutoMovieGarmentClosure {
  /** A retained vertex on the named panel, in flat metres. */
  export interface ISite {
    readonly panel: string;
    readonly point: IAutoMovieVector2;
  }
}
