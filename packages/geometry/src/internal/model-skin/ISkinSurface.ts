import type {
  IAutoMovieModelShapeSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface ISkinSurface {
  indices: number[];
  reserve(vertices: number, indices: number): void;
  bind(
    influences: readonly IAutoMovieModelShapeSkin.IInfluence[],
  ): (
    point: IAutoMovieVector3,
  ) => number;
  bindPalette(
    parts: readonly string[],
  ): (
    point: IAutoMovieVector3,
    weights: readonly number[],
  ) => number;
}
