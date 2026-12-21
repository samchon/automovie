import type {
  IAutoMovieCompilerEntityDraw,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMovieRenderSoftPropFrame,
  IAutoMovieResult,
} from "@automovie/interface";

export interface IClothExchangeReader {
  readonly interval: IAutoMovieMotionInterval;
  readonly prop: IAutoMovieCompilerEntityDraw.IReader;
  readCloth(
    filmSecond: number,
  ): IAutoMovieResult<IAutoMovieRenderSoftPropFrame, IAutoMovieCompilerFinding, null>;
}
