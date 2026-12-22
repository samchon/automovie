import type {
  AutoMovieFacialControlChannel,
  AutoMovieHumanoidBone,
  IAutoMovieClip,
  IAutoMovieCompiledEffect,
  IAutoMovieCompilerClothExchange,
  IAutoMovieCompilerEntityDraw,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerGarmentInspection,
  IAutoMovieCompilerHarmonicRelease,
  IAutoMovieCompilerInspection,
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerReader,
  IAutoMovieCompilerSelection,
  IAutoMovieCompilerTrackClearance,
  IAutoMovieCompilerVerdict,
  IAutoMovieCompilerWaterPool,
  IAutoMovieConstraintError,
  IAutoMovieConstraintValidation,
  IAutoMovieEffectSample,
  IAutoMovieExpression,
  IAutoMovieExpressionJoint,
  IAutoMovieFitHumanPhysicalStandingPose,
  IAutoMovieFormationPoseTake,
  IAutoMovieGait,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentTopology,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieHumanoidRetargetProps,
  IAutoMovieHumanoidRetargetResult,
  IAutoMovieImportedNodeMotionProps,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieJointAxes,
  IAutoMovieLookAt,
  IAutoMovieLowerWaterFeature,
  IAutoMovieMaterializeCompiledEffects,
  IAutoMovieMotion,
  IAutoMovieMotionCondition,
  IAutoMovieMotionConditionVerdict,
  IAutoMovieMotionError,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetRoot,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanVerdicts,
  IAutoMovieMotionInterval,
  IAutoMovieMotionMoved,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionPlan,
  IAutoMovieMotionSample,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalCoupledTargetError,
  IAutoMoviePhysicalPlayback,
  IAutoMoviePhysicalPlaybackError,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationError,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePinStanceTargets,
  IAutoMoviePose,
  IAutoMovieProductionFrameRate,
  IAutoMovieResolvedBone,
  IAutoMovieResolveInput,
  IAutoMovieResolveOutput,
  IAutoMovieRestFrame,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieSampledChannel,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieVisemeJoint,
  IAutoMovieWaterFeatureFrame,
} from "..";

import type { IAutoMovieCompilerEmpty } from "./IAutoMovieCompilerEmpty";
import type { IAutoMovieCompilerSampled } from "./IAutoMovieCompilerSampled";

/** Kinematics independent of a scene, camera or edit. */
export interface IAutoMovieCompilerMotion
  extends
    IAutoMovieCompilerHarmonicRelease,
    IAutoMovieCompilerEntityDraw,
    IAutoMovieCompilerTrackClearance,
    IAutoMovieCompilerClothExchange,
    IAutoMovieCompilerGarmentInspection,
    IAutoMovieCompilerWaterPool {
  /** Measure independent world observations with the compiler's geometry queries. */
  readonly inspection: IAutoMovieCompilerInspection;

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

  /** Resolve facial channels for a morph-only target using the same rules as a rig read. */
  expression(
    input: IAutoMovieCompilerMotion.IExpression,
  ): IAutoMovieResult<ReadonlyMap<string, number>, IAutoMovieConstraintError, null>;

  /** Sum MPEG-4 viseme contributions by channel before display clamping for lip-sync measurement. */
  visemes(
    input: IAutoMovieHumanVisemeWeights,
  ): IAutoMovieResult<ReadonlyMap<string, number>, IAutoMovieConstraintError, null>;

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
   * Bind a water feature to its domain. Reuse the domain step across views.
   * Camera distance selects spray detail independently of the physical solve.
   */
  water(
    input: Pick<IAutoMovieLowerWaterFeature.IProps, "feature" | "domain">,
  ): IAutoMovieResult<
    IAutoMovieCompilerReader<
      Pick<IAutoMovieLowerWaterFeature.IProps, "time" | "cameraDistance">,
      IAutoMovieResult<IAutoMovieWaterFeatureFrame, IAutoMovieCompilerFinding, null>
    >,
    IAutoMovieCompilerFinding,
    null
  >;

  /** Resolve each cue against its owner and refuse missing or ambiguous recipes and zones. */
  effects(
    input: IAutoMovieMaterializeCompiledEffects.IProps,
  ): IAutoMovieResult<readonly IAutoMovieCompiledEffect[], IAutoMovieCompilerFinding, null>;

  /** Bind one compiled stream. Camera distance affects only the displayed particle subset. */
  effect(
    effect: IAutoMovieCompiledEffect,
  ): IAutoMovieResult<
    IAutoMovieCompilerReader<
      IAutoMovieCompilerMotion.IEffectTime,
      IAutoMovieResult<IAutoMovieEffectSample, IAutoMovieCompilerFinding, null>
    >,
    IAutoMovieCompilerFinding,
    null
  >;

  /**
   * Solve the earliest drag-free launch to a world mark at a given speed, or
   * read a known launch after a positive elapsed time. Gravity acts along -Y.
   * The result gives the initial velocity in m/s, seconds and final position
   * in metres. Refuse an unreachable target or an unrepresentable flight.
   */
  ballistic(
    input: { from: IAutoMovieVector3 } & (
      | { to: IAutoMovieVector3; speed: number; constraint: "total" | "horizontal" }
      | { velocity: IAutoMovieVector3; time: number }
    ),
  ): IAutoMovieResult<{
    time: number;
    velocity: IAutoMovieVector3;
    position: IAutoMovieVector3;
  }, IAutoMovieConstraintError, null>;

  /** Seconds to fall a finite nonnegative distance in metres from rest under standard gravity. */
  freeFallTime(drop: number): IAutoMovieResult<number, IAutoMovieConstraintError, null>;

  /** Pin each continuous stance run from parallel resolved frames and ground observations. */
  pinStance(
    input: IAutoMoviePinStanceTargets.IProps,
  ): IAutoMovieResult<IAutoMoviePinStanceTargets.IResult, IAutoMovieConstraintError, null>;

  /** Check authored pose channels and ranges against the supplied skeleton. */
  validatePose(
    pose: IAutoMoviePose,
    skeleton: IAutoMovieSkeleton,
  ): IAutoMovieConstraintValidation;

  /**
   * Fit world segment targets to a supported physical stance.
   *
   * Preserve measured residuals on refusal. The physical fit does not certify
   * the source pose's clinical limits.
   */
  fitStanding(
    input: IAutoMovieFitHumanPhysicalStandingPose.IInput,
  ): IAutoMovieFitHumanPhysicalStandingPose.IResult;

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
  retarget(request: IAutoMovieHumanoidRetargetProps): IAutoMovieHumanoidRetargetResult;

  /** A supplied program is local to the call. A string resolves a submitted id. */
  program(
    program: string | IAutoMovieMotionDefinition | IAutoMovieCompilerSelection<"program">,
  ): IAutoMovieResult<IAutoMovieMotionPlan, IAutoMovieCompilerFinding, null>;

  /** Film interval of one performer or the whole performance when omitted. */
  extent(
    performance: IAutoMoviePerformanceReader.ISource,
    performerId?: string,
  ): IAutoMovieResult<IAutoMovieMotionInterval, IAutoMovieCompilerFinding, null>;

  /** Resolve either an action occurrence or a track cue, including unreferenced tracks. */
  instant(
    performance: IAutoMoviePerformanceReader.ISource,
    cue: IAutoMovieMotionPerformance.ICue,
  ): IAutoMovieResult<number, IAutoMovieCompilerMotion.IFinding, null>;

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

  /** Inspect all independent actions, including those after a dropped action. */
  diagnose(
    performance: IAutoMoviePerformanceReader.ISource,
  ): IAutoMovieResult<readonly IAutoMovieCompilerMotion.IOutcome[], IAutoMovieCompilerFinding, null>;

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

  /** Judge a condition on prepared movements or one performance. Refuse missing subjects. */
  judge(
    source: IAutoMoviePerformanceReader.ISource | readonly IAutoMovieMotionMoved[],
    condition: IAutoMovieMotionCondition,
  ): IAutoMovieResult<IAutoMovieMotionConditionVerdict, IAutoMovieCompilerMotion.IFinding, null>;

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

  /** Bind externally recorded particles to panel charts without running a cloth solve. */
  garment(
    input: IAutoMovieCompilerMotion.IGarment,
  ): IAutoMovieResult<IAutoMovieGarmentHistory, IAutoMovieCompilerFinding, null>;

  /** Assess the entire performance. Passing samples alone cannot establish a proof. */
  audit(
    performance: IAutoMoviePerformanceReader.ISource,
    rate: IAutoMovieProductionFrameRate,
  ): IAutoMovieResult<readonly IAutoMovieCompilerMotion.ICheck[], IAutoMovieCompilerFinding, null>;

  /** Read only the selected tracks, their ancestors and interpolation support. */
  playbackWindow(
    window: IAutoMoviePerformanceReader.IWindow,
  ): IAutoMovieResult<IAutoMoviePerformanceReader, IAutoMovieCompilerFinding, null>;

  /** Include corrected display geometry and its motion on the same interval. */
  shapeWindow(
    window: IAutoMoviePerformanceReader.IWindow,
  ): IAutoMovieResult<IAutoMoviePerformanceReader, IAutoMovieCompilerFinding, null>;
  boundWindow(
    window: IAutoMoviePerformanceReader.IWindow,
  ): IAutoMovieResult<IAutoMoviePerformanceReader.IBound, IAutoMovieCompilerFinding, null>;
  eventWindow(
    performance: IAutoMoviePerformanceReader.ISource,
    interval: IAutoMovieMotionInterval,
  ): IAutoMovieResult<readonly IAutoMoviePerformanceReader.IEvent[], IAutoMovieCompilerFinding, null>;
  inspect(
    performance: IAutoMoviePerformanceReader.ISource,
    request: IAutoMoviePerformanceReader.IInspection,
  ): IAutoMovieResult<IAutoMoviePerformanceReader.IAssessment, IAutoMovieCompilerFinding, null>;

  /** Reuse preparation across rates and include the exact terminal pose. */
  record(
    performance: IAutoMoviePerformanceReader.ISource,
    rates: readonly IAutoMovieProductionFrameRate[],
    request?: IAutoMoviePerformanceReader.IRequest,
  ): IAutoMovieResult<IAutoMovieCompilerMotion.IRecording, IAutoMovieCompilerMotion.IFinding, IAutoMovieCompilerMotion.IPreview | null>;

  /**
   * Simulate an independent physical scene and publish its playback archive.
   *
   * Apply the same identity, byte limit and partial failure rules as a
   * performance window. Keep solver state private.
   */
  simulate(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    maximumBytes: number,
  ): IAutoMovieResult<
    IAutoMovieCompilerMotion.IArchive,
    IAutoMovieCompilerMotion.IFinding | IAutoMovieCompilerLocated<IAutoMoviePhysicalPlaybackError>,
    IAutoMoviePhysicalSimulation.IPrefix | null
  >;

  /**
   * Publish one complete physical window for solver-free playback.
   *
   * Select the zero-based index in simulations. Refuse missing or kinematic
   * windows. Check the byte limit before allocating the archive. A completed
   * frame prefix on failure cannot be published as an archive.
   */
  encodeSimulation(
    performance: IAutoMoviePerformanceReader.ISource,
    window: number,
    maximumBytes: number,
  ): IAutoMovieResult<
    IAutoMovieCompilerMotion.IArchive,
    IAutoMovieCompilerMotion.IFinding | IAutoMovieCompilerLocated<IAutoMoviePhysicalPlaybackError>,
    IAutoMoviePhysicalSimulation.IPrefix | null
  >;

  /**
   * Admit an external physical playback archive.
   *
   * Check identity, protocol, integrity and limits before expanding records.
   * The returned reader owns its bytes and needs no live simulation.
   */
  decodeSimulation(
    bytes: Uint8Array,
    identity: string,
    limits: IAutoMovieCompilerMotion.IArchiveLimits,
  ): IAutoMovieResult<IAutoMoviePhysicalPlayback, IAutoMoviePhysicalPlaybackError | IAutoMovieCompilerFinding<"stale">, null>;

  /** Check coverage, source and track order, then reconstruct held props. */
  replay(
    recording: IAutoMovieCompilerMotion.IRecording | IAutoMoviePerformanceReader.ISource,
    decoded: IAutoMovieCompilerMotion.IDecoded,
  ): IAutoMovieResult<IAutoMoviePerformanceReader, IAutoMovieCompilerFinding, null>;
}

export declare namespace IAutoMovieCompilerMotion {
  /** Synchronous playback observation on the retained performance clock. */
  export interface IDisplayedCast {
    /**
     * Read all Human subjects together once per audit instant, in seconds.
     * Each subject occurs exactly once. The reader owns the returned data.
     */
    read(seconds: number): readonly IDisplayedSubject[];
  }

  /** One displayed pose with every canonical carrier represented once. */
  export interface IDisplayedSubject {
    /** Subject identity in the retained performance. */
    readonly subject: string;
    /** Absolute placements, independent of array order. */
    readonly bones: readonly IDisplayedBone[];
  }

  /** Bone frame in canonical world coordinates, in metres with a unit rotation. */
  export interface IDisplayedBone extends IAutoMovieRigidTransform {
    /** Canonical skeleton identity after resolving display aliases. */
    readonly bone: AutoMovieHumanoidBone;
  }

  /** Body segments and a rigid probe carried by a prop on the same clock. */
  export interface IRigidProbe {
    readonly subject: string;
    /** Nonempty selection of the performer's own bones, excluding descendants unless named. */
    readonly bones: readonly AutoMovieHumanoidBone[];
    readonly prop: string;
    /** Shape in the named prop's local frame. */
    readonly shape: IAutoMoviePhysicalShape;
  }

  /** One signed separation at a chosen side of a contact transition. */
  export interface IRigidGap extends IRigidProbe {
    readonly instant: IAutoMoviePerformanceReader.IInstant;
  }

  /** Sample both ends of the interval and any supplied action keys. */
  export interface IPenetration extends IRigidProbe {
    readonly interval: IAutoMovieMotionInterval;
    readonly rate: IAutoMovieProductionFrameRate;
    /** Additional performance seconds, including off-grid action keys. */
    readonly instants: readonly number[];
  }

  /** Worst sampled depths in metres, zero for separated or touching shapes. */
  export interface IDepths {
    /** Eligible self-collision pairs with at least one selected bone. */
    readonly self: number;
    /** Selected segments against the moving rigid probe. */
    readonly rigid: number;
  }

  /**
   * A retained frame, a named subject's root or a fixed world reference.
   * A site names a performer or prop in the shared subject namespace.
   * For a prop use its id in `performer` and the single site name in `path`.
   */
  export type ComparisonFrame =
    | IAutoMoviePerformanceReader.IFrameRequest
    | Required<IAutoMovieMotionFrameTargetRoot>
    | IAutoMovieMotionFrameTargetWorld
    | IAutoMovieCompilerMotion.IMidpoint
    | IAutoMovieCompilerMotion.ISegment
    | IAutoMovieCompilerMotion.ICenterOfMass
    | IAutoMovieCompilerMotion.IBearing
    | IAutoMovieCompilerMotion.IPoint;

  /** Midpoint of two posed joint origins in world metres, without axes. */
  export interface IMidpoint {
    readonly type: "midpoint";
    readonly performer: string;
    readonly bones: readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone];
  }

  /**
   * Start at the first posed joint origin in world metres. Its +Y axis
   * points toward the second joint origin. Refuse missing or coincident
   * origins. The segment has no roll or forward axis.
   *
   * Compare two segments starting at the same joint with `tilt` to read
   * the included angle in degrees.
   */
  export interface ISegment {
    readonly type: "segment";
    readonly performer: string;
    readonly bones: readonly [from: AutoMovieHumanoidBone, to: AutoMovieHumanoidBone];
  }

  /**
   * Mass-weighted centre of the performer's posed segments in world metres,
   * without axes. Require complete segment masses and all segment frames.
   */
  export interface ICenterOfMass {
    readonly type: "centerOfMass";
    readonly performer: string;
  }

  /** A fixed world point in metres, without an implied orientation. */
  export interface IPoint {
    readonly type: "point";
    readonly point: IAutoMovieVector3;
    /** Unit outward direction for comparisons using +Y. No forward axis. */
    readonly normal?: IAutoMovieVector3;
  }

  /**
   * A fixed point at `from` with a horizontal +Y axis and no forward axis.
   * For the unit XZ direction (x, z) from `from` to `to`, along uses (x, 0, z)
   * and across uses (z, 0, -x). Coincident XZ coordinates have no bearing.
   */
  export interface IBearing {
    readonly type: "bearing";
    /** World origin of the bearing, in metres. */
    readonly from: IAutoMovieVector3;
    /** World point defining its direction, in metres. */
    readonly to: IAutoMovieVector3;
    readonly direction: "along" | "across";
  }

  /** A sphere and a grasp frame following IAutoMovieMotionHumanGrasp.ITarget. */
  export interface IPowerGripRequest {
    readonly subject: string;
    readonly side: "left" | "right";
    /** World centre in metres. */
    readonly centre: IAutoMovieVector3;
    /** Positive physical radius in metres, independent of the opening. */
    readonly radius: number;
    /** Unit world direction of the palm normal into the sphere. */
    readonly approach: IAutoMovieVector3;
    /** Unit wrapped axis toward the thumb, perpendicular to the approach. */
    readonly axis: IAutoMovieVector3;
    /** Positive opening in metres. Set the palm half this far back from the centre. */
    readonly width: number;
    /** Positive flexion search step in degrees. */
    readonly step: number;
  }

  /** Fitted wrist and the five digits in thumb, index, middle, ring, little order. */
  export interface IPowerGrip {
    /** World transform of the hand at the wrist. */
    readonly wrist: IAutoMovieRigidTransform;
    /** Distance from the flat palm material point to the centre minus radius, in metres. */
    readonly standOff: number;
    readonly digits: readonly IPowerDigit[];
  }

  /** Signed clearances in metres. Negative values indicate penetration. */
  export interface IPowerDigit {
    readonly digit: "Thumb" | "Index" | "Middle" | "Ring" | "Little";
    /** Minimum gap reported by the closing solver. */
    readonly gap: number;
    /** Independently measured minimum capsule gap from the final joint pose. */
    readonly measuredGap: number;
    /** Clinical angles in proximal to distal order. */
    readonly joints: readonly IPowerJoint[];
  }

  /** Clinical rotation and upper flexion limit in degrees. */
  export interface IPowerJoint {
    readonly bone: AutoMovieHumanoidBone;
    readonly flexion: number;
    readonly abduction: number;
    readonly twist: number;
    readonly maximum: number;
  }

  /** Signed support of physical shapes at a single instant or across a sampling grid. */
  export interface IBoneExtent {
    readonly subject: string;
    /** Select every physical segment or a nonempty list of bones. Exclude simulation-only shapes. */
    readonly bones: "all" | readonly AutoMovieHumanoidBone[];
    /** Return extrema over the selected samples. No continuous bound is implied. */
    readonly at: IAutoMoviePerformanceReader.IInstant | IAutoMovieCompilerMotion.ISampling;
    /** Unit world direction. Use +Y to read heights above world zero. */
    readonly along: IAutoMovieVector3;
  }

  /** Extreme signed projections in metres from the world origin. */
  export interface IProjection {
    readonly min: number;
    readonly max: number;
  }

  /** Start at the opening and step by one frame through the last on-grid instant at or before the end. */
  export interface ISampling {
    readonly interval: IAutoMovieMotionInterval;
    readonly rate: IAutoMovieProductionFrameRate;
  }

  /** Repeated observations of the same quantity across takes. */
  export type IDispersion =
    | {
        /** Film seconds or signed elevation in degrees, without angle wrapping. */
        readonly unit: "s" | "deg";
        /** @minItems 1 */
        readonly values: readonly number[];
      }
    | {
        /** World positions or displacements in a common frame, in metres. */
        readonly unit: "m";
        /** @minItems 1 */
        readonly values: readonly IAutoMovieVector3[];
      };

  export interface IReleaseRequest {
    /** Unique id of a release in the reader's interactions. */
    readonly interaction: string;
    /**
     * Estimate release velocity from the displayed sphere centre at the
     * incoming limit and one and two steps earlier under the same custody.
     * Use the derivative of the quadratic through these three observations,
     * independently of the planned velocity. Refuse collapsed sample times.
     */
    readonly incoming?: IAutoMovieCompilerMotion.IIncoming;
    /**
     * Point in world metres on the vertical plane perpendicular to the
     * planned horizontal launch velocity. Require a nonzero horizontal
     * velocity and a positive sphere-centre crossing on the first free
     * gravity-only leg. Include the incoming limit at its closing instant.
     */
    readonly crossing?: IAutoMovieVector3;
  }

  export interface IIncoming {
    /**
     * Spacing of the incoming observations in film seconds.
     *
     * @exclusiveMinimum 0
     */
    readonly step: number;
    /** Film second from release through the retained end, inclusive. */
    readonly until: number;
    /** Fixed world target in metres for the extrapolated centre. */
    readonly target: IAutoMovieVector3;
  }

  export interface IRelease {
    /** Magnitude of the published world launch velocity in metres per second. */
    readonly speed: number;
    /** Signed degrees above horizontal, positive upward. Refuse zero speed. */
    readonly elevation: number;
    /** Seconds after launch to the requested crossing. Absent unless requested. */
    readonly crossing?: number;
    /** Present exactly when the incoming observations were requested. */
    readonly incoming?: IAutoMovieCompilerMotion.IIncomingResult;
  }

  export interface IIncomingResult {
    /** Estimated world velocity in metres per second. */
    readonly velocity: IAutoMovieVector3;
    /** Magnitude of the estimated velocity in metres per second. */
    readonly speed: number;
    /** World centre in metres at until under gravity alone, ignoring later impacts. */
    readonly position: IAutoMovieVector3;
    /** Distance in metres from that predicted centre to the fixed target. */
    readonly miss: number;
  }

  /** Compare origins, relative displacement or the directions of two axes. */
  export interface IFrameComparison {
    readonly first: ComparisonFrame;
    readonly second: ComparisonFrame;
    /** Choose the earliest tied sample. Omission selects the maximum. */
    readonly extremum?: "minimum" | "maximum";
    /**
     * Linear measures use metres. Distance is spatial, horizontal uses XZ,
     * rise and depth take second minus first along world Y and Z respectively.
     * Projection takes second minus first along the first operand's +Y axis.
     * It is signed and requires that axis.
     * Drift measures displacement of the first origin in the second frame
     * since the opening sample.
     *
     * Tilt, opposition and aim use unsigned degrees. Tilt compares +Y axes. Opposition
     * compares first +Y with second -Y. Aim compares first +Z with the
     * direction from first to second and refuses coincident origins.
     * Elevation is the signed angle of first +Z above the plane normal
     * to second +Y, in degrees from -90 to 90, positive toward second +Y.
     */
    readonly measure:
      | "distance"
      | "horizontal"
      | "rise"
      | "depth"
      | "projection"
      | "drift"
      | "tilt"
      | "opposition"
      | "aim"
      | "elevation";
    /** Hold the first operand at this instant. Omit to sample both together. */
    readonly firstAt?: IAutoMoviePerformanceReader.IInstant;
    readonly at: IAutoMoviePerformanceReader.IInstant | ISampling;
  }

  /** Observe each pair together on the regular grid, excluding off-grid events. */
  export interface IDistancePeaks {
    /** Nonempty list. Refuse any missing or ambiguous frame. */
    readonly pairs: readonly {
      readonly first: ComparisonFrame;
      readonly second: ComparisonFrame;
    }[];
    readonly at: ISampling;
    /** Exclusive distance threshold in metres. */
    readonly above: number;
  }

  /** Sampled separation in metres at a local peak. */
  export interface IDistancePeak extends IPeak {
    /** Zero-based index in the requested pairs. */
    readonly pair: number;
  }

  /** Observe consecutive grid samples without inserting event or contact times. */
  export interface IPeakSpeed {
    /** Nonempty list. Refuse any missing or ambiguous frame. */
    readonly frames: readonly ComparisonFrame[];
    readonly at: ISampling;
  }

  /** One observation, with the time on the retained performance clock. */
  export interface IPeak {
    readonly value: number;
    readonly filmSecond: number;
  }

  /** Sample the subject's retained foot plants at the specified frame rate. */
  export interface IPlantRequest {
    readonly subject: string;
    readonly rate: IAutoMovieProductionFrameRate;
  }

  /** Identify the plant responsible for a measured peak in metres. */
  export interface IPlantPeak extends IPeak {
    readonly action: string;
    readonly part: "leftFoot" | "rightFoot";
  }

  /** A null peak means no eligible plant exists for that measurement. */
  export interface IPlantPeaks {
    /** Maximum XZ displacement from each socket's first selection in its plant. */
    readonly slip: IPlantPeak | null;
    /** Maximum absolute world Y of the selected socket on ground plants only. */
    readonly grounded: IPlantPeak | null;
  }

  /** Select one crossing and the minimum sampling rate for both swings. */
  export interface IStepOverRequest {
    readonly subject: string;
    readonly action: string;
    /** Omit only when the subject and action identify a single occurrence. */
    readonly occurrence?: IAutoMoviePerformanceReader.IAction["occurrence"];
    readonly rate: IAutoMovieProductionFrameRate;
  }

  /** Both swings in the order the feet crossed. */
  export interface IStepOver {
    readonly lead: IStepSwing;
    readonly trail: IStepSwing;
  }

  /** Measurements in metres against the obstacle and the landing surface. */
  export interface IStepSwing {
    readonly side: "left" | "right";
    /** Sole clearance required by the crossing law. */
    readonly required: number;
    readonly heel: IStepSocket;
    readonly ball: IStepSocket;
    readonly toe: IStepSocket;
    /** Lowest signed height of the three sites above the landing floor at contact. */
    readonly landingHeight: number;
  }

  /** Crossing and landing of one displayed foot site. */
  export interface IStepSocket {
    /**
     * Earliest minimum signed height above the top in the closed interval
     * between the near and far edges along the entered heading. Null if no
     * sample fell in that interval.
     */
    readonly clearance: IPeak | null;
    /** Signed distance along the entered heading past the far edge at contact. */
    readonly beyond: number;
  }

  /** Parameters for a two-foot stability observation. */
  export interface IStabilityRequest {
    readonly subject: string;
    readonly at: IAutoMoviePerformanceReader.IInstant;
    /**
     * Seconds to either side of the observation for centre of mass velocity.
     * @exclusiveMinimum 0
     */
    readonly halfStep: number;
    /**
     * Pendulum length in multiples of the subject's measured neutral hip height.
     * @exclusiveMinimum 0
     */
    readonly pendulumHipHeights: number;
  }

  /** Recorded particle positions with independent drawing vertices at chart seams. */
  export interface IGarment
    extends Pick<IAutoMovieGarmentHistory, "subject" | "item" | "cut" | "material"> {
    readonly topology: IAutoMovieGarmentTopology;
    /** Nonempty and strictly increasing in film time. Interpolate positions linearly. */
    readonly samples: readonly IAutoMovieCompilerMotion.IGarmentSample[];
  }

  /** One recorded state, with support effective from this sample. */
  export interface IGarmentSample {
    /** Film seconds. */
    readonly time: number;
    readonly support: string;
    /** One finite world XYZ triple in metres per physical particle in topology order. */
    readonly positions: readonly number[];
  }

  /** An observation on an effect's cue clock. */
  export interface IEffectTime {
    /** Requested seconds, including instants outside the active window. */
    readonly time: number;
    /**
     * View distance in metres. Omit for full detail.
     *
     * @minimum 0
     */
    readonly cameraDistance?: number;
  }

  /** Fixed inputs for applying successive sparse poses to one skeleton. */
  export interface IRig {
    readonly skeleton: IAutoMovieSkeleton;
    /** Per-bone rotation axes for the supplied rig. */
    readonly jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;
    /** Clinical neutral relative to rig rest. Omit for rig-space angles. */
    readonly restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
    /** Apply declared limits after expression and gaze when requested. */
    readonly clampToRom?: boolean;
    readonly expressionJoints?: readonly IAutoMovieExpressionJoint[];
    readonly visemeJoints?: readonly IAutoMovieVisemeJoint[];
    readonly lookAt?: IAutoMovieLookAt;
    /** Route speech through the model's dedicated viseme targets. */
    readonly visemeTargets?: boolean;
    /**
     * The channels past ARKit's 52 that this face has shapes of its own for.
     * Absent: none. A channel without a shape plays on its neighbours, as
     * `AutoMovieFacialControlChannel` states for each.
     */
    readonly facialChannels?: readonly AutoMovieFacialControlChannel[];
  }

  /** Expand a preset and channel overrides, then apply the requested speech routing. */
  export interface IExpression extends Pick<
    IAutoMovieCompilerMotion.IRig,
    "expressionJoints" | "visemeJoints" | "visemeTargets" | "facialChannels"
  > {
    /** Null leaves the expression neutral before speech. */
    readonly expression: IAutoMovieExpression | null;
    readonly visemes?: IAutoMovieHumanVisemeWeights;
  }

  /** One independent read. Unspecified bones start at the bound rest pose. */
  export interface IRigPose {
    readonly pose: IAutoMoviePose;
    readonly expression?: IAutoMovieExpression | null;
    readonly visemes?: IAutoMovieHumanVisemeWeights;
  }

  /** The applied pose and its matching geometry and facial outputs. */
  export interface IRigSample extends IAutoMovieMotionSample {
    /** Parent-first, in the reader's reachable bone order. */
    readonly bones: readonly IAutoMovieResolvedBone[];
    /** Helper-local frames in skeleton helper order after driver evaluation. */
    readonly helpers: readonly IAutoMovieTransform[];
    /** Final expression and speech weights by display channel. */
    readonly weights: ReadonlyMap<string, number>;
    /** The expression's channels that this face can show in no way. */
    readonly unmapped: readonly AutoMovieFacialControlChannel[];
  }

  /** Retain the topology across reads and changes of the playing clip. */
  export interface IRigReader extends IAutoMovieCompilerReader<
    IAutoMovieCompilerMotion.IRigPose,
    IAutoMovieResult<IAutoMovieCompilerMotion.IRigSample, IAutoMovieConstraintError, null>
  > {
    /** A detached view of the hierarchy used for this binding. */
    readonly topology: IAutoMovieSkeletonTopology;
  }

  /** Clip-local seconds select all channels at the same instant. */
  export interface IClipReader extends IAutoMovieCompilerReader<
    number,
    IAutoMovieResult<readonly IAutoMovieSampledChannel[], IAutoMovieCompilerFinding, null>
  > {
    /** Canonical channel keys in the same order as each read. */
    readonly keys: readonly string[];
  }

  /** One replacement per affected performer, starting on the shared join. */
  export interface IBranchEdit {
    /** A retained film second inside the source and strictly before the join. */
    readonly savedSecond: number;
    readonly after: IAutoMovieMotionPerformance.IActionKey;
    /** Every omitted performer keeps its original track. */
    readonly suffix: readonly IAutoMovieCompilerMotion.ISuffix[];
  }

  /** Replace all later actions on one track. Its first implicit start is the join. */
  export interface ISuffix {
    readonly performer: string;
    readonly actions: readonly IAutoMovieMotionPerformance.IAction[];
  }

  /** Independent retained performances with a common prefix. */
  export interface IBranch {
    readonly source: IAutoMoviePerformanceReader;
    readonly branch: IAutoMoviePerformanceReader;
    /** First film second owned by the replacement. */
    readonly branchStart: number;
  }

  /** Independent allocation limits, including frames omitted by held runs. */
  export interface IArchiveLimits {
    /**
     * @type uint64
     * @maximum 9007199254740991
     */
    readonly maximumBytes: number;
    /**
     * @type uint64
     * @maximum 9007199254740991
     */
    readonly maximumFrames: number;
    /**
     * @type uint64
     * @maximum 9007199254740991
     */
    readonly maximumSegments: number;
  }

  /** Publication bytes owned by the caller and the matching manifest fields. */
  export interface IArchive {
    readonly bytes: Uint8Array<ArrayBuffer>;
    readonly header: Readonly<Pick<IAutoMoviePhysicalPlayback.IHeader, "identity" | "protocol" | "end" | "rate">>;
  }

  /** Resolve the current caller chain on both native and structural failures. */
  export type IFinding =
    | IAutoMovieCompilerFinding
    | IAutoMovieCompilerMotion.IPlacedError
    | IAutoMovieCompilerLocated<IAutoMoviePhysicalCoupledTargetError>
    | IAutoMovieCompilerLocated<IAutoMoviePhysicalSimulationError>;

  export type IPlacedError = IAutoMovieCompilerLocated<IAutoMovieMotionError>;

  /** A diagnostic row grants no playback or publication rights. */
  export interface IOutcome {
    readonly performer: string;
    readonly action: string;
    /** Zero-based index in the authored performer's actions, absent on an already bound reader. */
    readonly ordinal?: number;
    /** Admission here concerns the action clock alone. Only a proof warrants infeasibility. */
    readonly status: "admitted" | "undecided" | "infeasible" | "blocked";
    /** Native findings preserve the action, occurrence, axis, value and feasible range. */
    readonly findings: readonly IAutoMovieCompilerMotion.IPlacedError[];
    /** A failed row has no played span. Dependent skips identify firstDroppedAction. */
    readonly outcome: IAutoMovieResult<IAutoMoviePerformanceReader.IAction, IAutoMovieCompilerFinding, null>;
  }

  export interface ICheck {
    /** Individual support checks apply even when there is no second subject. */
    readonly condition:
      | readonly ["human-balance", performer: string]
      | readonly ["clearance", first: string, second: string];
    readonly interval: IAutoMovieMotionInterval;
    readonly samples: readonly number[];
    readonly verdict: IAutoMovieCompilerVerdict | IAutoMovieCompilerSampled | IAutoMovieCompilerEmpty;
    readonly evidence: readonly IAutoMoviePerformanceReader.IEvidence[];
    readonly findings: readonly IAutoMovieCompilerFinding[];
  }

  export interface IPreview {
    readonly reader: IAutoMoviePerformanceReader;
    readonly schedules: readonly IAutoMovieCompilerMotion.ISchedule[];
    readonly terminal: IAutoMoviePerformanceReader.ISample;
  }

  export interface IRecording extends IAutoMovieCompilerMotion.IPreview {
    /** Compiler-computed identity covering the source, bind, placement and schedules. */
    readonly source: string;
    /** Detached playback data in schedule order. Transfer these rows without the reader. */
    readonly decoded: readonly IAutoMovieCompilerMotion.IDecoded[];
  }

  /** Match each rate, instant, link, attachment and particle before playback. */
  export interface IDecoded {
    /** Identity of the bound source and this schedule, verifiable in a separate session. */
    readonly source: string;
    readonly rate: IAutoMovieProductionFrameRate;
    /** Root and articulated joints for each recorded performer at exact scheduled instants. */
    readonly tracks: readonly IAutoMovieCompilerMotion.ITrack[];
    readonly custody: readonly IAutoMoviePerformanceReader.ICustody[];
    /** Independently decoded meshes and spray. Check every scheduled frame and domain step. */
    readonly effects: readonly IAutoMovieCompilerMotion.IEffects[];
    readonly particles: readonly IAutoMovieCompilerMotion.IParticles[];
  }

  export interface IEffects {
    readonly filmSecond: number;
    readonly samples: readonly IAutoMoviePerformanceReader.IEffect[];
  }

  export interface IParticles {
    readonly prop: string;
    readonly filmSecond: number;
    /** Packed world xyz metres in the source's physical vertex order. */
    readonly positions: readonly number[];
  }

  export interface ISchedule {
    readonly rate: IAutoMovieProductionFrameRate;
    readonly filmSeconds: readonly number[];
  }

  export interface ITrack {
    readonly performer: string;
    readonly joint: string;
    readonly filmSeconds: readonly number[];
    /** Child to parent in metres. The root is relative to world. */
    readonly frames: readonly IAutoMovieRigidTransform[];
  }
}
