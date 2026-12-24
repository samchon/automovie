import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerSelection,
  IAutoMovieConstraintError,
  IAutoMovieFitHumanPhysicalStandingPose,
  IAutoMovieFormationPoseTake,
  IAutoMovieGait,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieHumanoidRetargetProps,
  IAutoMovieHumanoidRetargetResult,
  IAutoMovieImportedNodeMotionProps,
  IAutoMovieMotion,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionPlan,
  IAutoMoviePerformanceReader,
  IAutoMoviePinStanceTargets,
  IAutoMovieResult,
} from "..";
import type { IAutoMovieCompilerMotion } from "./IAutoMovieCompilerMotion";

/**
 * Turn a declaration, a supplied clip or a pose into motion.
 *
 * @todo Waits for the engine's reads of a frame, a distance over an interval, a
 *   constraint's force and its error. Then those four reads replace this query.
 */
export interface IAutoMovieCompilerMotionAuthor {
  /**
   * Prepare a full performance or selected tracks with their dependencies.
   *
   * On refusal a partial reader exposes only certified results, including
   * each cue track's valid prefix. Never assign an instant to a dropped cue.
   */
  prepare(
    performance: IAutoMoviePerformanceReader.ISource,
    request?: IAutoMoviePerformanceReader.IRequest,
  ): IAutoMovieResult<IAutoMoviePerformanceReader, IAutoMovieCompilerMotion.IFinding, IAutoMoviePerformanceReader | null>;

  /**
   * Replace the tail at the compiled exit of a named action.
   *
   * Keep the original source and all samples before the join. Resolve new
   * actions in the retained scope. Refuse an empty head, tail or replacement,
   * a cut through coupled actions or a replacement that changes the prefix.
   * Return the original reader alone if the source prepared but the edit failed.
   */
  branch(
    source: IAutoMoviePerformanceReader.ISource,
    edit: IAutoMovieCompilerMotion.IBranchEdit,
  ): IAutoMovieResult<
    IAutoMovieCompilerMotion.IBranch,
    IAutoMovieCompilerMotion.IFinding,
    IAutoMoviePerformanceReader | null
  >;

  /** A supplied program is local to the call. A string resolves a submitted id. */
  program(
    program: string | IAutoMovieMotionDefinition | IAutoMovieCompilerSelection<"program">,
  ): IAutoMovieResult<IAutoMovieMotionPlan, IAutoMovieCompilerFinding, null>;

  /**
   * Sample one authored gait for the named skeleton.
   *
   * Require a positive integer sample count. Pose i is at phase i / samples.
   * Exclude the repeated closing pose.
   */
  gait(
    skeleton: string,
    gait: IAutoMovieGait,
    samples: number,
  ): IAutoMovieResult<IAutoMovieFormationPoseTake, IAutoMovieCompilerFinding, null>;

  /** Convert decoded node tracks to clinical motion under the supplied mapping and error bounds. */
  adopt(
    request: IAutoMovieImportedNodeMotionProps,
  ): IAutoMovieResult<IAutoMovieMotion, IAutoMovieCompilerFinding, null>;

  /** Retain a target-valid clip and its contact diagnostics if pinning fails. */
  retarget(
    request: IAutoMovieHumanoidRetargetProps,
  ): IAutoMovieHumanoidRetargetResult;

  /** Pin each continuous stance run from parallel resolved frames and ground observations. */
  pinStance(
    input: IAutoMoviePinStanceTargets.IProps,
  ): IAutoMovieResult<IAutoMoviePinStanceTargets.IResult, IAutoMovieConstraintError, null>;

  /**
   * Fit world segment targets to a supported physical stance.
   *
   * Preserve measured residuals on refusal. The physical fit does not certify
   * the source pose's clinical limits.
   */
  fitStanding(
    input: IAutoMovieFitHumanPhysicalStandingPose.IInput,
  ): IAutoMovieFitHumanPhysicalStandingPose.IResult;

  /** Resolve facial channels for a morph-only target using the same rules as a rig read. */
  expression(
    input: IAutoMovieCompilerMotion.IExpression,
  ): IAutoMovieResult<ReadonlyMap<string, number>, IAutoMovieConstraintError, null>;

  /** Sum MPEG-4 viseme contributions by channel before display clamping for lip-sync measurement. */
  visemes(
    input: IAutoMovieHumanVisemeWeights,
  ): IAutoMovieResult<ReadonlyMap<string, number>, IAutoMovieConstraintError, null>;
}
