import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

/** One stay of a hand at its work, in film seconds. */
export interface IHandVisit {
  readonly side: AutoMovieHumanSide;
  /** The hand sets out. */
  readonly start: number;
  /** The hand is at its work. */
  readonly arrival: number;
  /** The hand leaves its work. */
  readonly release: number;
  /** The hand is where the body has it again; it stays at its work when absent. */
  readonly back?: number;
  /** The working frame in the frame of the wrist, which the hand may turn about +Y. */
  readonly material: Frame;
  /** The hand touches what it works on. */
  readonly touch?: true;
  /** The turn in degrees that the hand takes where the arm admits it. */
  readonly preferred: number;
  /** The instants whose poses bound every other one of the work. */
  readonly decisive: readonly number[];
  /** Where the working frame lies. */
  place(
    instant: Reader.IInstant,
    owner: Reader.ISubject,
  ): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null>;
}
