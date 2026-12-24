import type {
  IAutoMovieCompiledEffect,
  IAutoMovieCompilerClothExchange,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerGarmentInspection,
  IAutoMovieCompilerHarmonicRelease,
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerReader,
  IAutoMovieCompilerWaterPool,
  IAutoMovieConstraintError,
  IAutoMovieEffectSample,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentLevel,
  IAutoMovieLowerWaterFeature,
  IAutoMovieMaterializeCompiledEffects,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalPlayback,
  IAutoMoviePhysicalPlaybackError,
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieWaterFeatureFrame,
} from "..";
import type { IAutoMovieCompilerMotion } from "./IAutoMovieCompilerMotion";

/**
 * Simulate bodies, cloth, water and effects, and solve flights in closed form.
 *
 * @todo Waits for the engine's one simulation of bodies, soft bodies, contacts
 *   and attachments. Then that request replaces this query.
 */
export interface IAutoMovieCompilerMotionPhysics
  extends
    IAutoMovieCompilerHarmonicRelease,
    IAutoMovieCompilerClothExchange,
    IAutoMovieCompilerGarmentInspection,
    IAutoMovieCompilerWaterPool {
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
  freeFallTime(
    drop: number,
  ): IAutoMovieResult<number, IAutoMovieConstraintError, null>;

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

  /** Bind externally recorded particles to panel charts without running a cloth solve. */
  garment(
    input: IAutoMovieCompilerMotion.IGarment,
  ): IAutoMovieResult<IAutoMovieGarmentHistory, IAutoMovieCompilerFinding, null>;

  /**
   * Move a performer's garments by coarser meshes too, and certify each against the full cloth.
   *
   * The full cloth comes first and the coarser levels follow by spacing. Refuse a spacing
   * that is no coarser than a garment's own or that loses one of its openings or holds.
   *
   * Certifying solves the full cloth and every level once. The database keeps the
   * certificates, so a level that is not drawn costs no solve after that.
   */
  prepareGarmentLevels(
    props: IAutoMovieGarmentLevel.IProps,
  ): IAutoMovieResult<readonly IAutoMovieGarmentLevel[], IAutoMovieCompilerFinding, null>;
}
