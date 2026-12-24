import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A compiled staging of the trial, read by the names of its declaration. */
export interface ITrialReader {
  /** What was declared. */
  readonly staging: IAutoMovieStaging;

  /** Motion and report. */
  readonly compiled: IAutoMovieStagingCompilation;

  /** What is not as it was asked, each finding as JSON text. Empty for a success. */
  readonly findings: readonly string[];

  /** What is told beside them and faults nothing, in the same form. */
  readonly warnings: readonly string[];

  /** Each declared statement by its id, also those inside a cycle. */
  readonly statements: ReadonlyMap<string, IAutoMovieStagingStatement>;

  /** Seconds. */
  readonly end: number;

  /** The second of a moment, in a stated pass where a cycle owns it. */
  moment(id: string, pass?: number): number;

  /** When a relation holds, one interval for each pass, in the order of time. */
  spans(relation: string): readonly IAutoMovieMotionInterval[];

  /** The relations that hold at a second. */
  relations(second: number): readonly string[];

  /** Where the root, a link or a site of a body is in the world. */
  frame(body: string, part: string | null, second: number, side?: AutoMovieCompilerSide): IAutoMovieRigidTransform;

  /** A coordinate, written `joint.axis`. */
  value(body: string, coordinate: string, second: number): number;

  /** Its change in a second. */
  rate(body: string, coordinate: string, second: number, side?: AutoMovieCompilerSide): number;

  /** The common centre of mass of some bodies. */
  mass(bodies: readonly string[], second: number): IAutoMovieVector3;
}
