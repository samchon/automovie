import type { IAutoMovieVector3 } from "@automovie/interface";

// The signed correction interval in radians includes the entry pose (zero).
// Branch selects the sign of the turn between projected links at full weight.
export interface ILimbHinge {
  readonly axis: IAutoMovieVector3;
  readonly branch: -1 | 1;
  readonly minimum: number;
  readonly maximum: number;
}
