import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

export interface ICutChart {
  readonly panel: IAutoMovieGarmentPanel;
  readonly placement?: IAutoMovieGarmentCut.IPlacement;
  readonly landmarks: ReadonlyMap<string, IAutoMovieVector2>;

  /** Which way the curve goes on at each landmark that was found on one, of any length. */
  readonly headings: ReadonlyMap<string, IAutoMovieVector2>;
  readonly lengths: ReadonlyMap<string, number>;
}
