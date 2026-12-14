import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One prepared rotation segment, its rate and bounds when certified. */
export interface IRotationSpan {
  readonly restsAtEnds: boolean;
  readonly at: (u: number) => IAutoMovieQuaternion;
  readonly rate: ((u: number) => IAutoMovieVector3) | undefined;
  readonly speedBound: number | undefined;
  readonly peak: number | undefined;
}
