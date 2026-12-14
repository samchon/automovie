import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One axis of a chart, its unit vector and its turn. */
export interface IJointChartAxis {
  unit: Readonly<IAutoMovieVector3>;
  turn: (angle: number) => IAutoMovieQuaternion;
}
