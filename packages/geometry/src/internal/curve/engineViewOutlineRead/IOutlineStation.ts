import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

/** Coordinate and derivatives shared by outlines with the same station map. */
export interface IOutlineStation {
  readonly parameter: IAutoMovieConstructionOutlineParameter | undefined;
  readonly x: number;
  readonly change: [number, number] | null;
  readonly representable: boolean;
  /** Largest absolute spline derivatives admitted by the station map. */
  readonly slopeLimit: number;
  readonly curvatureLimit: number;
  /** Last natural spline span within this station's outline reads. */
  span: number;
}
