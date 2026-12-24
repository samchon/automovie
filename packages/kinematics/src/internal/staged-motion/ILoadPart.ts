import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedMass,
  IAutoMovieVector3,
} from "@automovie/interface";

/** What a relation bears over a part of its time, as one record of a common mass tells it. */
export interface ILoadPart {
  /** Seconds. */
  readonly interval: IAutoMovieMotionInterval;

  /** The record. Its numbers count from its own begin. */
  readonly mass: IAutoMovieResolvedMass;

  /** The load, or `null` when the mass moves without the help of this relation. */
  readonly load: IAutoMovieResolvedMass.ILoad | null;

  /** 1 when the load acts on the second body, -1 when it acts on the first. */
  readonly sign: 1 | -1;

  /** Where the touch rests while nothing is borne. `null` when nothing ever is. */
  readonly rest: IAutoMovieVector3 | null;

  /** Greatest error of the point, metres. */
  readonly distance: number;

  /** Greatest error of the force, newtons. */
  readonly force: number;

  /** Greatest error of the moment, newton metres. */
  readonly moment: number;
}
