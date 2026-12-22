import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/** One throw of a juggled pattern, on the film clock. */
export interface IJuggleThrow {
  readonly row: Reader.IAction;
  readonly prop: string;
  readonly side: AutoMovieHumanSide;
  readonly time: number;
  /** Seconds to `point`. */
  readonly duration: number;
  /** Where the centre of the prop comes down to a hand, in the world. */
  readonly point: Vector;
  /** Whether a hand takes it there. */
  readonly caught: boolean;
}
