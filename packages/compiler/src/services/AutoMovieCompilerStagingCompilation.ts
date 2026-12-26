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
import {
  AutoMovieKinematicsFindingPlacing,
  AutoMovieKinematicsLoadReading,
  AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

import type { IPlayedStaging } from "../internal/staging-compilation/IPlayedStaging";
import { compileStagingMotion } from "../internal/staging-compilation/compileStagingMotion";
import { registerPasses } from "../internal/staging-compilation/registerPasses";
import { reportPlayed } from "../internal/staging-compilation/reportPlayed";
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
   * missing, conditions that contradict each other, a goal or a condition that is
   * missed although the author made it a demand, and a part that is not calculated
   * yet. An error among them makes the answer a failure, with the motion and its
   * report as value. The value is `null` only when no body is left to draw.
   *
   * Each part is a record of its own, so an edit computes what it reaches. The
   * same staging gives the same motion to the last bit, whatever was compiled
   * before it in the session. The cost is that of the solves, whose number
   * follows from what does not hold and from the tolerance, and never from a
   * frame rate.
   */
  export function install(props: IProps): ICompile {
    return open(props).compile;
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
    const passes: ReturnType<typeof registerPasses> = registerPasses(
      props.records,
    );
    // Normalize away `demand.report` and authored `staging.report` so motion, loads,
    // report and compile share one played record without re-solving on report-only edits.
    const stripReport = (staging: IAutoMovieStaging): IAutoMovieStaging => {
      if (staging.report === undefined) return staging;
      const { report: _report, ...rest } = staging;
      return rest;
    };
    const withAuthoredReport = <T extends { readonly staging: IAutoMovieStaging }>(
      resolved: T,
      authored: IAutoMovieStaging["report"],
    ): T => {
      if (resolved.staging.report === authored) return resolved;
      const { report: _prev, ...rest } = resolved.staging;
      return {
        ...resolved,
        staging: authored === undefined ? rest : { ...rest, report: authored },
      };
    };
    const motionRequestOf = ({
      staging,
      continues,
      demand,
    }: IRequest): IRequest => {
      const bareStaging: IAutoMovieStaging = stripReport(staging);
      if (demand === undefined)
        return { staging: bareStaging, ...(continues && { continues }) };
      const { report: _report, ...rest } = demand;
      const hasMotionDemand: boolean = Object.keys(rest).length > 0;
      return {
        staging: bareStaging,
        ...(continues && { continues }),
        ...(hasMotionDemand ? { demand: rest } : {}),
      };
    };
    const played = props.records.record<
      IRequest,
      IPlayedStaging,
      AutoMovieStagingFindingKind,
      IPlayedStaging | null
    >({
      name: "stagingCompilation.played",
      opaque: true,
      identity: ({ staging }) => staging.id,
      compute: (context, { staging, continues, demand }) =>
        AutoMovieKinematicsStepPlaying.tell(staging.id, "compile", null, () =>
          compileStagingMotion({
            passes: passes(context),
            staging,
            continues: continues ?? null,
            demand,
            rig: (reference, options) => props.rig(context, reference, options),
            inspect: props.inspect
              ? (played) => props.inspect!(context, played)
              : undefined,
          }),
        ),
    });

    const loadReader = props.records.record<
      IRequest,
      IAutoMovieCompilerStaging.ILoadReader,
      AutoMovieStagingFindingKind,
      IAutoMovieCompilerStaging.ILoadReader | null
    >({
      name: "stagingCompilation.loadReader",
      opaque: true,
      identity: ({ staging }) => staging.id,
      compute: (context, request) => {
        const drawn = played(context, motionRequestOf(request));
        const { value } = drawn;
        if (value === null)
          return {
            success: false,
            errors: drawn.success ? [] : drawn.errors,
            ...(drawn.warnings && { warnings: drawn.warnings }),
            value: null,
          };
        const { motion, timed } = value;
        const prepared: AutoMovieKinematicsLoadReading.IReader | null =
          timed === undefined
            ? null
            : AutoMovieKinematicsLoadReading.prepare({
                ...timed,
                motion,
              });
        const reader: IAutoMovieCompilerStaging.ILoadReader = {
          read: ({ second, side }) =>
            prepared === null ? [] : prepared.read(second, side),
        };
        // Expose the retained played staging via a private symbol so opaque byte
        // accounting charges its buffers and shares owners with `played`.
        Object.defineProperty(reader, LOAD_SOURCE, {
          value,
          enumerable: false,
        });
        return drawn.success
          ? {
              success: true,
              value: reader,
              ...(drawn.warnings && { warnings: drawn.warnings }),
            }
          : {
              success: false,
              value: reader,
              errors: drawn.errors,
              ...(drawn.warnings && { warnings: drawn.warnings }),
            };
      },
    });

    const buildCompilation = (
      context: IAutoMovieCompilerQueryContext,
      request: IRequest,
    ): IAutoMovieStagingResult<
      IAutoMovieStagingCompilation,
      IAutoMovieStagingCompilation | null
    > => {
      const drawn = played(context, motionRequestOf(request));
      if (drawn.value === null)
        return {
          success: false,
          value: null,
          errors: drawn.success ? [] : drawn.errors,
          ...(drawn.warnings && { warnings: drawn.warnings }),
        };
      const { motion, reportBasis } = drawn.value;
      const authoredReport: IAutoMovieStaging["report"] = request.staging.report;
      if (request.demand?.report === false) {
        const baseStaging = reportBasis.type === "played"
          ? reportBasis.timed.staging
          : reportBasis.staging;
        const staging = withAuthoredReport(baseStaging, authoredReport);
        const compilation: IAutoMovieStagingCompilation = {
          motion,
          report: AutoMovieKinematicsStepPlaying.untested(staging, motion),
        };
        return drawn.success
          ? { ...drawn, value: compilation }
          : { ...drawn, value: compilation };
      }
      const reportTarget: IPlayedStaging =
        reportBasis.type === "played"
          ? {
              ...drawn.value,
              reportBasis: {
                ...reportBasis,
                timed: {
                  ...reportBasis.timed,
                  staging: withAuthoredReport(
                    reportBasis.timed.staging,
                    authoredReport,
                  ),
                },
              },
            }
          : {
              ...drawn.value,
              reportBasis: {
                ...reportBasis,
                staging: withAuthoredReport(reportBasis.staging, authoredReport),
              },
            };
      const reported = reportPlayed(passes(context), reportTarget);
      const all = AutoMovieKinematicsFindingPlacing.distinct([
        ...AutoMovieKinematicsFindingPlacing.read(drawn),
        ...reported.findings,
      ]);
      const errors = all.filter(({ severity }) => severity === "error");
      const warnings = all.filter(({ severity }) => severity !== "error");
      const beside = warnings.length === 0 ? {} : { warnings };
      const compilation: IAutoMovieStagingCompilation = {
        motion,
        report: reported.report,
      };
      return errors.length === 0
        ? { success: true, value: compilation, ...beside }
        : { success: false, value: compilation, errors, ...beside };
    };

    return {
      compile: buildCompilation,
      motion: (context, request) => {
        const drawn = played(context, motionRequestOf(request));
        return drawn.success
          ? { ...drawn, value: drawn.value.motion }
          : { ...drawn, value: drawn.value && drawn.value.motion };
      },
      report: (context, request) => {
        const compiled = buildCompilation(context, {
          ...request,
          ...(request.demand ? { demand: { ...request.demand, report: true } } : {}),
        });
        return compiled.success
          ? { ...compiled, value: compiled.value.report }
          : { ...compiled, value: compiled.value && compiled.value.report };
      },
      prepareLoads: (context, request) =>
        loadReader(context, motionRequestOf(request)),
      loads: (context, request) => {
        const reader = loadReader(context, motionRequestOf(request));
        if (reader.value === null)
          return {
            success: false,
            value: null,
            errors: reader.success ? [] : reader.errors,
            ...(reader.warnings && { warnings: reader.warnings }),
          };
        const values = reader.value.read({
          second: request.second,
          side: request.side,
        });
        return reader.success
          ? {
              success: true,
              value: values,
              ...(reader.warnings && { warnings: reader.warnings }),
            }
          : {
              success: false,
              value: values,
              errors: reader.errors,
              ...(reader.warnings && { warnings: reader.warnings }),
            };
      },
    };
  }
}

/** Private symbol attaching the retained played staging to `loadReader` for opaque byte accounting. */
const LOAD_SOURCE: unique symbol = Symbol("loadSource");
