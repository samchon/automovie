import type { IAutoMovieVector3 } from "@automovie/interface";

// Inputs share the entry frame at the shoulder or hip. Point and pole are
// offsets from that origin in metres. Twist is about the root-to-goal line.
export interface ILimbTarget {
  readonly point: IAutoMovieVector3;
  readonly pole: IAutoMovieVector3;
  readonly twistRadians: number;
  readonly weight: number;
}
