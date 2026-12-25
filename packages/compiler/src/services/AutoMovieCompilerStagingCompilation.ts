import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieRig,
  IAutoMovieStagedLoad,
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsLoadReading } from "@automovie/kinematics";

import { compileStaging } from "../internal/staging-compilation/compileStaging";
import { registerPasses } from "../internal/staging-compilation/registerPasses";
import { tellWork } from "../internal/staging-compilation/tellWork";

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
     * Whether a declaration that one body names is a dressing on the body of what another
     * one names. Absent, no body wears another one, and nothing is told of it.
     */
    readonly isWornBy?: IIsWornBy;
  }

  /** Tell whether one declaration is worn by another one. */
  export type IIsWornBy = (
    context: IAutoMovieCompilerQueryContext,
    dressing: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
    body: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
  ) => boolean;

  /**
   * Give the rig of a declaration that a body names, and what is wrong with it beside the best
   * one that could be made. Without any rig the body is left out of the motion.
   */
  export type IReadRig = (
    context: IAutoMovieCompilerQueryContext,
    reference: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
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
  }

  /** The installed compilation. A failure brings the motion too, unless there is nothing to draw. */
  export type ICompile = (
    context: IAutoMovieCompilerQueryContext,
    request: IRequest,
  ) => IAutoMovieStagingResult<IAutoMovieStagingCompilation, IAutoMovieStagingCompilation | null>;

  /** One second of the motion of a request. */
  export interface ILoadRequest extends IRequest {
    /** The second on the clock of the staging. */
    readonly second: number;

    /** From which side a change at this second is read. */
    readonly side: AutoMovieCompilerSide;
  }

  /**
   * Read what each relation of the motion of a request bears, in the order of its relations.
   * It is `null` for one that does not hold then or bears nothing. It fails only when there is
   * no motion.
   */
  export type IReadLoads = (
    context: IAutoMovieCompilerQueryContext,
    request: ILoadRequest,
  ) => IAutoMovieStagingResult<readonly (IAutoMovieStagedLoad | null)[]>;

  /** What can be asked of a staging. */
  export interface IOperations {
    /** Compile it. */
    readonly compile: ICompile;

    /** Read its loads. The staging is compiled again for them, from the records of its parts. */
    readonly loads: IReadLoads;
  }

  /**
   * Register every part and return the function that compiles a staging.
   *
   * A staging is compiled in stages, each once: rigs and names, times, ways and
   * bases, movement of the masses, places of contacts, what does not hold and
   * the solves for it, curves, loose parts, and last the judgement on what is
   * played. What a later stage changes for an earlier one, such as a load that
   * asks for more time, runs a fixed number of rounds, and rounds that did not
   * settle are in the report.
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

  /** Register every part once and return all that can be asked of a staging. */
  export function open(props: IProps): IOperations {
    const passes: ReturnType<typeof registerPasses> = registerPasses(
      props.records,
    );
    const draw = (
      context: IAutoMovieCompilerQueryContext,
      { staging, continues }: IRequest,
    ): ReturnType<typeof compileStaging> =>
      tellWork(staging.id, "compile", null, () =>
        compileStaging({
          passes: passes(context),
          staging,
          continues: continues ?? null,
          rig: (reference) => props.rig(context, reference),
          isWornBy: (dressing, body) => props.isWornBy?.(context, dressing, body) ?? false,
        }));
    return {
      compile: (context, request) => {
        const drawn: ReturnType<typeof draw> = draw(context, request);
        return drawn.success
          ? { ...drawn, value: drawn.value.compilation }
          : { ...drawn, value: drawn.value && drawn.value.compilation };
      },
      loads: (context, request) => {
        const drawn: ReturnType<typeof draw> = draw(context, request);
        const { value } = drawn;
        if (value === null)
          return {
            success: false,
            errors: drawn.success ? [] : drawn.errors,
            ...(drawn.warnings && { warnings: drawn.warnings }),
            value: null,
          };
        const { compilation: { motion }, timed } = value;
        const { second, side } = request;
        // Where every body only stands no relation is left.
        return {
          success: true,
          value: timed === undefined
            ? []
            : AutoMovieKinematicsLoadReading.read({
                ...timed,
                motion,
                second,
                side,
              }),
        };
      },
    };
  }
}
