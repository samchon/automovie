import type {
  AutoMovieRenderMetric,
  IAutoMovieRenderAnalysisGap,
} from "@automovie/interface";

/** A cause that leaves metrics without a number, told once for all it befalls. */
export interface IFrameDrawableGap extends Pick<
  IAutoMovieRenderAnalysisGap,
  "status" | "remedy"
> {
  readonly metrics: readonly AutoMovieRenderMetric[];

  /** @param first Smallest id among them. */
  readonly reason: (count: number, first: string) => string;
}
