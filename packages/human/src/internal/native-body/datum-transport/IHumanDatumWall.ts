import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

/** Material wall transport in the named segment's local millimetre frame. */
export interface IHumanDatumWall {
  readonly frame: string;
  /** Resolve once on first use. Null denotes the identity transport. */
  prepare(chain: readonly IAutoMovieHumanSegmentJoint[]):
    ((point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple) | null;
}
