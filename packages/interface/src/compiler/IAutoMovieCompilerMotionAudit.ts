import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerInspection,
  IAutoMovieCompilerTrackClearance,
  IAutoMovieConstraintValidation,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMotionCondition,
  IAutoMovieMotionConditionVerdict,
  IAutoMovieMotionHumanVerdicts,
  IAutoMovieMotionInterval,
  IAutoMovieMotionMoved,
  IAutoMoviePerformanceReader,
  IAutoMoviePose,
  IAutoMovieProductionFrameRate,
  IAutoMovieRestFrame,
  IAutoMovieResult,
  IAutoMovieSkeleton,
} from "..";

import type { IAutoMovieCompilerMotion } from "./IAutoMovieCompilerMotion";

/**
 * Judge and measure motion that was prepared or displayed.
 *
 * @todo Waits for the engine's reads of a frame, a distance over an interval, a
 *   constraint's force and its error. Then those four reads replace this query.
 */
export interface IAutoMovieCompilerMotionAudit extends IAutoMovieCompilerTrackClearance {
  /** Measure independent world observations with the compiler's geometry queries. */
  readonly inspection: IAutoMovieCompilerInspection;

  /** Assess the entire performance. Passing samples alone cannot establish a proof. */
  check(
    performance: IAutoMoviePerformanceReader.ISource,
    rate: IAutoMovieProductionFrameRate,
  ): IAutoMovieResult<readonly IAutoMovieCompilerMotion.ICheck[], IAutoMovieCompilerFinding, null>;

  /** Inspect all independent actions, including those after a dropped action. */
  diagnose(
    performance: IAutoMoviePerformanceReader.ISource,
  ): IAutoMovieResult<readonly IAutoMovieCompilerMotion.IOutcome[], IAutoMovieCompilerFinding, null>;

  /** Assess a prepared performance as the request asks. */
  inspect(
    performance: IAutoMoviePerformanceReader.ISource,
    request: IAutoMoviePerformanceReader.IInspection,
  ): IAutoMovieResult<IAutoMoviePerformanceReader.IAssessment, IAutoMovieCompilerFinding, null>;

  /** Judge a condition on prepared movements or one performance. Refuse missing subjects. */
  judge(
    source: IAutoMoviePerformanceReader.ISource | readonly IAutoMovieMotionMoved[],
    condition: IAutoMovieMotionCondition,
  ): IAutoMovieResult<IAutoMovieMotionConditionVerdict, IAutoMovieCompilerMotion.IFinding, null>;

  /**
   * Check authored pose channels and ranges against the supplied skeleton. A
   * turned joint without a stated range is free, and one warning names all such.
   *
   * @param restFrames Clinical angles at rest, with which an unposed joint counts
   *   in a limit that several share. A joint without one rests at zero.
   */
  validatePose(
    pose: IAutoMoviePose,
    skeleton: IAutoMovieSkeleton,
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
  ): IAutoMovieConstraintValidation;

  /**
   * Observe joint jumps and abrupt turns over a displayed interval in film seconds.
   *
   * Include both endpoints. Refuse missing observations. An empty finding list
   * describes the sampled motion only.
   */
  continuity(
    performance: IAutoMoviePerformanceReader,
    subject: string,
    interval: IAutoMovieMotionInterval,
    rate: IAutoMovieProductionFrameRate,
  ): IAutoMovieResult<readonly IAutoMovieMotionHumanVerdicts.IFinding[], IAutoMovieCompilerFinding, null>;

  /**
   * Assess the displayed Human cast on the retained performance clock.
   *
   * Omit the interval for the complete performance. Preserve action and
   * occurrence attribution, including partner checks. An unresolved bound
   * cannot yield a clean report. Use continuity for a single joint-path audit.
   *
   * Supply a decoded cast to audit the placements shown during playback.
   * The retained performance supplies the clock, rig and contact declarations.
   * Reconstruct relative rotations from displayed parents and children.
   * Refuse missing placements or unresolved constrained root rotations.
   * Never substitute live poses or rates for missing display evidence.
   */
  humanVerdicts(
    performance: IAutoMoviePerformanceReader,
    rate: IAutoMovieProductionFrameRate,
    interval?: IAutoMovieMotionInterval,
    display?: IAutoMovieCompilerMotion.IDisplayedCast,
  ): IAutoMovieResult<IAutoMovieMotionHumanVerdicts.IReport, IAutoMovieCompilerFinding, null>;

  /**
   * Project an existing report onto the film's performer paths and clock.
   *
   * Supply a report for the displayed interval. Subtract the performance
   * second at the opening frame (zero by default) from timed findings.
   * Preserve untimed findings and refuse missing paths without resampling.
   */
  humanInspection(
    report: IAutoMovieMotionHumanVerdicts.IReport,
    performers: readonly IAutoMovieMotionHumanVerdicts.IPerformer[],
    start?: number,
  ): IAutoMovieResult<
    Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage">,
    IAutoMovieCompilerFinding,
    null
  >;

  /**
   * Measure sampled penetration of selected body segments.
   *
   * Split the interval into ceil(duration × frame rate) equal steps. Read
   * both endpoints and each additional in-range instant once. Refuse missing
   * colliders or poses. These maxima do not bound motion between samples.
   */
  penetration(
    performance: IAutoMoviePerformanceReader,
    request: IAutoMovieCompilerMotion.IPenetration,
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IDepths, IAutoMovieCompilerFinding, null>;

  /**
   * Read the minimum signed gap to the prop across selected segments.
   *
   * Return metres, positive for separation and negative for penetration.
   * Refuse unavailable shapes or frames. Skip self-collision work.
   */
  rigidGap(
    performance: IAutoMoviePerformanceReader,
    request: IAutoMovieCompilerMotion.IRigidGap,
  ): IAutoMovieResult<number, IAutoMovieCompilerFinding, null>;

  /**
   * Observe a retained release and the requested independent measurements.
   * Refuse missing or ambiguous releases and unavailable samples. A launch
   * alone supplies no evidence of the preceding displayed movement.
   */
  release(
    performance: IAutoMoviePerformanceReader,
    request: IAutoMovieCompilerMotion.IReleaseRequest,
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IRelease, IAutoMovieCompilerFinding, null>;

  /**
   * Return the root mean square distance from the arithmetic mean in the
   * input unit. Give every observation equal weight and divide by the full
   * count. A single observation or a constant series has zero dispersion.
   * Refuse empty or mixed inputs and unrepresentable results.
   */
  dispersion(
    request: IAutoMovieCompilerMotion.IDispersion,
  ): IAutoMovieResult<number, IAutoMovieCompilerFinding, null>;

  /**
   * Compare two frames at one instant or on a regular sampling grid.
   *
   * Return the earliest sampled extremum. Refuse missing frames, including
   * a missing orientation when the requested measurement depends on it.
   */
  compareFrames(
    performance: IAutoMoviePerformanceReader,
    request: IAutoMovieCompilerMotion.IFrameComparison,
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IPeak, IAutoMovieCompilerFinding, null>;

  /**
   * Find interior peaks in the distances between paired world origins.
   * A peak exceeds the preceding value and the threshold and is at least
   * the following value. Keep the first sample of a plateau. Return an
   * empty list when no sample qualifies. Order by time, then pair index.
   */
  distancePeaks(
    performance: IAutoMoviePerformanceReader,
    request: IAutoMovieCompilerMotion.IDistancePeaks,
  ): IAutoMovieResult<readonly IAutoMovieCompilerMotion.IDistancePeak[], IAutoMovieCompilerFinding, null>;

  /**
   * Return the greatest world distance per second between consecutive
   * samples of the same frame origin, in m/s. Report the later sample's
   * time and keep the earliest tie. Refuse a grid with no complete pair.
   */
  peakSpeed(
    performance: IAutoMoviePerformanceReader,
    request: IAutoMovieCompilerMotion.IPeakSpeed,
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IPeak, IAutoMovieCompilerFinding, null>;

  /**
   * Close an isolated hand around a sphere using the retained subject's
   * flat palm, phalanx capsules and joint limits. The wrist is free. This
   * observation neither moves the subject nor establishes arm reachability.
   * Refuse missing material or range evidence.
   */
  powerGrip(
    performance: IAutoMoviePerformanceReader,
    request: IAutoMovieCompilerMotion.IPowerGripRequest,
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IPowerGrip, IAutoMovieCompilerFinding, null>;

  /**
   * Project the selected bones' physical shapes onto a world axis.
   * Refuse an empty selection, missing colliders or unavailable poses.
   */
  boneExtent(
    performance: IAutoMoviePerformanceReader,
    request: IAutoMovieCompilerMotion.IBoneExtent,
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IProjection, IAutoMovieCompilerFinding, null>;

  /**
   * Measure foot slip and deviation from the ground during declared plants.
   *
   * Start a grid at each plant opening and include the end only if on the
   * grid. Use the declared pivot or select the lowest heel, ball or toe,
   * retaining the earlier socket in that order for ties within one micrometre.
   * Keep the earliest peak and refuse missing samples or a lost plant opening.
   */
  plantPeaks(
    performance: IAutoMoviePerformanceReader,
    request: IAutoMovieCompilerMotion.IPlantRequest,
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IPlantPeaks, IAutoMovieCompilerFinding, null>;

  /**
   * Observe the displayed feet during a placed obstacle crossing.
   *
   * Divide each swing from toe-off to contact into ceil(duration × rate)
   * equal intervals, including both exact endpoints. Read the three material
   * sites on the posed foot at each instant. Refuse missing sites, incomplete
   * swings and ambiguous actions. Samples cannot certify continuous clearance.
   */
  stepOver(
    performance: IAutoMoviePerformanceReader,
    request: IAutoMovieCompilerMotion.IStepOverRequest,
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IStepOver, IAutoMovieCompilerFinding, null>;

  /**
   * Measure the extrapolated centre of mass against the XZ convex hull of
   * both feet's heel, ball and toe points. Return signed metres, positive
   * inside. Use standard gravity and a centred difference of world positions.
   * Refuse missing evidence, a discontinuous or incomplete sampling window,
   * or a degenerate support hull.
   */
  stabilityMargin(
    performance: IAutoMoviePerformanceReader,
    request: IAutoMovieCompilerMotion.IStabilityRequest,
  ): IAutoMovieResult<number, IAutoMovieCompilerFinding, null>;

  /**
   * Read the largest sampled excess over the default Human joint limits.
   *
   * Keep the unrounded excess in degrees before applying any reporting
   * tolerance. Return zero when all observed joints are within their limits.
   * Break ties at the earliest sample and refuse missing pose evidence.
   */
  rangePeak(
    performance: IAutoMoviePerformanceReader,
    subject: string,
    sampling: IAutoMovieCompilerMotion.ISampling,
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IPeak, IAutoMovieCompilerFinding, null>;
}
