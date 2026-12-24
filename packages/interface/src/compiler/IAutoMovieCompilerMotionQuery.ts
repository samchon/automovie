import type {
  IAutoMovieClip,
  IAutoMovieCompilerEntityDraw,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerReader,
  IAutoMovieConstraintError,
  IAutoMovieMotion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionSample,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionFrameRate,
  IAutoMovieResolveInput,
  IAutoMovieResolveOutput,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "..";

import type { IAutoMovieCompilerMotion } from "./IAutoMovieCompilerMotion";

/**
 * Read prepared motion: its instants and windows, a recording and what a rig shows.
 *
 * @todo Waits for the engine's reads of a frame, a distance over an interval, a
 *   constraint's force and its error. Then those four reads replace this query.
 */
export interface IAutoMovieCompilerMotionQuery extends IAutoMovieCompilerEntityDraw {
  /** Resolve either an action occurrence or a track cue, including unreferenced tracks. */
  instant(
    performance: IAutoMoviePerformanceReader.ISource,
    cue: IAutoMovieMotionPerformance.ICue,
  ): IAutoMovieResult<number, IAutoMovieCompilerMotion.IFinding, null>;

  /** Film interval of one performer or the whole performance when omitted. */
  extent(
    performance: IAutoMoviePerformanceReader.ISource,
    performerId?: string,
  ): IAutoMovieResult<IAutoMovieMotionInterval, IAutoMovieCompilerFinding, null>;

  /**
   * Resolve a live action target into a world frame at a retained instant.
   *
   * The subject supplies implicit body references and measured limb lengths.
   * Refuse an unsupported target, missing observations or an unreachable
   * point. Preserve the orientation of the target's declared frame.
   */
  frame(
    performance: IAutoMoviePerformanceReader,
    subject: string,
    target: IAutoMovieMotionFrameTarget,
    instant: IAutoMoviePerformanceReader.IInstant,
  ): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieCompilerFinding, null>;

  /** Read only the selected tracks, their ancestors and interpolation support. */
  playbackWindow(
    window: IAutoMoviePerformanceReader.IWindow,
  ): IAutoMovieResult<IAutoMoviePerformanceReader, IAutoMovieCompilerFinding, null>;

  /** Include corrected display geometry and its motion on the same interval. */
  shapeWindow(
    window: IAutoMoviePerformanceReader.IWindow,
  ): IAutoMovieResult<IAutoMoviePerformanceReader, IAutoMovieCompilerFinding, null>;

  /** Bound the space the selected tracks occupy over the window. */
  boundWindow(
    window: IAutoMoviePerformanceReader.IWindow,
  ): IAutoMovieResult<IAutoMoviePerformanceReader.IBound, IAutoMovieCompilerFinding, null>;

  /** List the events that fall within an interval of film seconds. */
  eventWindow(
    performance: IAutoMoviePerformanceReader.ISource,
    interval: IAutoMovieMotionInterval,
  ): IAutoMovieResult<readonly IAutoMoviePerformanceReader.IEvent[], IAutoMovieCompilerFinding, null>;

  /** Reuse preparation across rates and include the exact terminal pose. */
  record(
    performance: IAutoMoviePerformanceReader.ISource,
    rates: readonly IAutoMovieProductionFrameRate[],
    request?: IAutoMoviePerformanceReader.IRequest,
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IRecording, IAutoMovieCompilerMotion.IFinding, IAutoMovieCompilerMotion.IPreview | null>;

  /** Check coverage, source and track order, then reconstruct held props. */
  replay(
    recording: IAutoMovieCompilerMotion.IRecording | IAutoMoviePerformanceReader.ISource,
    decoded: IAutoMovieCompilerMotion.IDecoded,
  ): IAutoMovieResult<IAutoMoviePerformanceReader, IAutoMovieCompilerFinding, null>;

  /** Prepare a skeleton and its expression bindings independently of any clip. */
  prepareRig(
    input: IAutoMovieCompilerMotion.IRig,
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IRigReader, IAutoMovieConstraintError, null>;

  /** Bind a motion's own timeline and loop policy without a target skeleton. */
  preparePlayback(
    motion: IAutoMovieMotion,
  ): IAutoMovieResult<
    IAutoMovieCompilerReader<
      number,
      IAutoMovieResult<IAutoMovieMotionSample, IAutoMovieConstraintError, null>
    >,
    IAutoMovieConstraintError,
    null
  >;

  /**
   * Bind local transforms, clips, limits and drivers once for repeated reads.
   * Keep clamped violations and deferred drivers visible on each resolved frame.
   */
  prepareScene(
    input: Omit<IAutoMovieResolveInput, "seconds">,
  ): IAutoMovieResult<
    IAutoMovieCompilerReader<
      number,
      IAutoMovieResult<IAutoMovieResolveOutput, IAutoMovieConstraintError, null>
    >,
    IAutoMovieConstraintError,
    null
  >;

  /**
   * Retain a supplied clip on its own clock.
   *
   * Admit durations, tracks and unique channel keys once. Each finite read
   * follows the clip's declared loop and interpolation rules and returns
   * detached channels in track order.
   */
  prepareClip(
    clip: IAutoMovieClip,
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IClipReader, IAutoMovieCompilerFinding, null>;
}
