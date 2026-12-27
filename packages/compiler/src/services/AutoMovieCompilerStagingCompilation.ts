import type {
  AutoMovieCompilerSide,
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieCompilerReference,
  IAutoMovieCompilerStaging,
  IAutoMovieDeclaration,
  IAutoMovieRig,
  IAutoMovieStagedLoad,
  IAutoMovieStagedMotion,
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingDemand,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsStepPlaying } from "@automovie/kinematics";

import { COMPILATION } from "../internal/motion-archive/COMPILATION";
import { recordStagingReport } from "../internal/staging-compilation/recordStagingReport";
import { registerStaging } from "../internal/staging-compilation/registerStaging";
import type { AutoMovieCompilerRigReading } from "./AutoMovieCompilerRigReading";

/** Join all parts of the engine to the compilation of a staging. */
export namespace AutoMovieCompilerStagingCompilation {
  /** What the compilation stands on. */
  export interface IProps {
    /** Where each part records what it computes. */
    readonly records: IAutoMovieCompilerRecords;

    /**
     * The rig of a body whose staging names another declaration. The package that
     * owns the declaration makes it.
     */
    readonly rig: IReadRig;

    /**
     * Optional post-play inspection callback registered by a declaration owner to report
     * additional findings over the compiled bodies, timed staging and motion. Absent,
     * no extra post-play inspection runs.
     */
    readonly inspect?: IInspectPlayed;
  }

  /** Inspect a played staging after playback to append owner-specific findings. */
  export type IInspectPlayed = (
    context: IAutoMovieCompilerQueryContext,
    played: {
      readonly bodies: readonly IAutoMovieStagingBody[];
      readonly motion: IAutoMovieStagedMotion;
      readonly timed: AutoMovieKinematicsStepPlaying.IDrawn["timed"];
    },
  ) => readonly AutoMovieKinematicsStepPlaying.IFinding[];

  /**
   * Give the rig of a declaration that a body names, and what is wrong with it beside the best
   * one that could be made. Without any rig the body is left out of the motion.
   */
  export type IReadRig = (
    context: IAutoMovieCompilerQueryContext,
    reference: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
    options?: AutoMovieCompilerRigReading.IOptions,
  ) => IAutoMovieStagingResult<IAutoMovieRig, IAutoMovieRig | null>;

  /** One request. */
  export interface IRequest {
    /** What is compiled. */
    readonly staging: IAutoMovieStaging;

    /**
     * The state of an earlier motion at which it begins. A body of the same id and the
     * same rig that states no `start` takes its state over, speeds and loose parts
     * included. Absent, nothing went before.
     */
    readonly continues?: IAutoMovieStagedState;

    /** Optional consumer demand narrowing horizon, tolerance, outputs or report. */
    readonly demand?: IAutoMovieStagingDemand;
  }

  /** The installed compilation. A failure brings the motion too, unless there is nothing to draw. */
  export type ICompile = (
    context: IAutoMovieCompilerQueryContext,
    request: IRequest,
  ) => IAutoMovieStagingResult<IAutoMovieStagingCompilation, IAutoMovieStagingCompilation | null>;

  /** Compile only the motion of a staging, skipping report generation. */
  export type IReadMotion = (
    context: IAutoMovieCompilerQueryContext,
    request: IRequest,
  ) => IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null>;

  /** Build the staging report lazily over the cached played motion. */
  export type IReadReport = (
    context: IAutoMovieCompilerQueryContext,
    request: IRequest,
  ) => IAutoMovieStagingResult<IAutoMovieStagingReport, IAutoMovieStagingReport | null>;

  /** One second of the motion of a request. */
  export interface ILoadRequest extends IRequest {
    /** The second on the clock of the staging. */
    readonly second: number;

    /** From which side a change at this second is read. */
    readonly side: AutoMovieCompilerSide;
  }

  /**
   * Read what each relation of the motion of a request bears, in the order of its relations.
   * It is `null` for one that does not hold then or bears nothing. Errors and warnings of the
   * played motion are returned beside the loads; `value` is `null` only when there is no motion.
   */
  export type IReadLoads = (
    context: IAutoMovieCompilerQueryContext,
    request: ILoadRequest,
  ) => IAutoMovieStagingResult<
    readonly (IAutoMovieStagedLoad | null)[],
    readonly (IAutoMovieStagedLoad | null)[] | null
  >;

  /**
   * Prepare a reusable load reader for repeated timestamp reads without re-solving.
   * Errors and warnings of the played motion are returned beside the reader; `value` is
   * `null` only when there is no motion.
   */
  export type IPrepareLoads = (
    context: IAutoMovieCompilerQueryContext,
    request: IRequest,
  ) => IAutoMovieStagingResult<
    IAutoMovieCompilerStaging.ILoadReader,
    IAutoMovieCompilerStaging.ILoadReader | null
  >;

  /** What can be asked of a staging. */
  export interface IOperations {
    /** Compile it (motion and report). */
    readonly compile: ICompile;

    /** Compile only the motion without running `reportStaging`. */
    readonly motion: IReadMotion;

    /** Build the report lazily over the cached played motion. */
    readonly report: IReadReport;

    /** Read its loads at one second, reusing the cached played motion. */
    readonly loads: IReadLoads;

    /** Prepare a reusable load reader for repeated timestamp queries. */
    readonly prepareLoads: IPrepareLoads;
  }

  /**
   * Register every part and return the function that compiles a staging.
   *
   * A staging is compiled in stages, each once: rigs and names, times, ways and
   * bases, movement of the masses, places of contacts, what does not hold and
   * the solves for it, curves, loose parts, and last the judgement on what is
   * played. Meeting-contact rounds that replay a leg are bounded by
   * `AutoMovieKinematicsTouchFinding.ROUNDS_OF_BODY` rounds per staged body
   * (`ROUNDS_OF_BODY * bodies.length` rounds); when the limit is reached, the
   * compiler returns the best available motion together with `report.rounds`
   * entries and `undecided` findings naming the unsettled bodies, interval,
   * rounds run and remaining overlap.
   *
   * A staging that continues a motion is compiled like any other one. It gets the
   * state of that motion at one second and nothing else of it. A continued body that is
   * absent at that second, and one whose rig is another one, needs a `start`.
   *
   * Every stage is told to the observer of the session when it begins and ends,
   * and a solve with the statement that it serves. A host that prepares a scene hears of the
   * whole compilation and of each pose in the same way.
   *
   * It succeeds with a motion and a report. A wish that was missed is in the
   * report and is no failure.
   *
   * What cannot be played as declared stops nothing. It is left out or played the
   * nearest way, and a finding names it at its place: a name or a value that is
   * missing, conditions that contradict each other, everything but a wish that is
   * missed, such as a relation, a path, a limit of a rig or a distance, also where
   * something stronger held it back, and a part that is not calculated yet. An error
   * among them makes the answer a failure, with the motion and its report as value.
   * The value is `null` only when no body is left to draw.
   *
   * Each part is a record of its own, so an edit computes what it reaches. The
   * same staging gives the same motion to the last bit, whatever was compiled
   * before it in the session. The cost is that of the solves, whose number
   * follows from what does not hold and from the tolerance, and never from a
   * frame rate.
   */
  export function install(props: IProps): ICompile {
    return registerStaging(props).compile;
  }

  /**
   * Register every part once and return all that can be asked of a staging.
   *
   * One `played` record serves `compile`, `motion`, `report`, `loads` and `prepareLoads`,
   * with reports materialized lazily on demand. Meeting-contact rounds are bounded by
   * `AutoMovieKinematicsTouchFinding.ROUNDS_OF_BODY * bodies.length` rounds; exhausted
   * rounds return the best available motion with `report.rounds` and `undecided` findings.
   */
  export function open(props: IProps): IOperations {
    const operations = registerStaging(props);
    const identity = ({ staging }: IRequest): string => staging.id;
    const run = props.records.record<
      IRequest,
      IAutoMovieStagingCompilation,
      AutoMovieStagingFindingKind,
      IAutoMovieStagingCompilation | null
    >({
      name: COMPILATION,
      frozen: true,
      identity,
      compute: operations.compile,
    });
    return {
      ...operations,
      ...recordStagingReport(props.records, run, identity),
    };
  }
}
