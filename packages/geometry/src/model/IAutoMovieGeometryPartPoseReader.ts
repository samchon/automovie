import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMesh,
  IAutoMovieModelReader,
  IAutoMoviePartPose,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepared pure-geometry pose and inertia reader over one compiled part-model.
 *
 * Evaluates requested public ports and controls at supplied coordinates without
 * rebuilding the hierarchy or visiting unrelated kinematic branches.
 */
export interface IAutoMovieGeometryPartPoseReader {
  /**
   * Evaluate requested public ports and controls at the supplied absolute control values.
   *
   * Rejects unknown, unrequested, non-writable or conflicting control writes, and reports
   * range findings while returning the evaluated pose.
   *
   * The value of a hinge or a slide is measured from its own zero, where `home` is the value
   * of the compiled layout. The three coordinates of a ball are degrees from its joint frame:
   * `x` and `y` are the swing about `side` and about `axis` cross `side`, and `twist` is the
   * turn about `axis` before that swing. A coordinate that no control sets keeps its rest
   * value. The swing border and the ranges that follow another coordinate are checked in the
   * finished pose.
   *
   * @param from The values from which the model moves here. A latch that is shut at both
   *   keeps its coordinate where it is there, and another value is told. Absent, the pose
   *   stands alone and every latch holds what it finds.
   */
  pose(
    values: Readonly<Record<string, number>>,
    from?: Readonly<Record<string, number>>,
  ): IAutoMovieResult<
    IAutoMoviePartPose,
    IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
    IAutoMoviePartPose | null
  >;

  /**
   * Evaluate the model-space transform of one internal link at the supplied control values.
   *
   * Returns `null` when `link` is unknown. No finding is told, so a control that is left out
   * or a value beyond a stop shows in {@link linkFrameResult} alone.
   */
  linkFrame(
    link: string,
    values: Readonly<Record<string, number>>,
  ): IAutoMovieTransform | null;

  /**
   * Evaluate the model-space transform of one internal link alongside any coordinate findings.
   *
   * Returns `value: null` with a reference finding when `link` is unknown.
   */
  linkFrameResult(
    link: string,
    values: Readonly<Record<string, number>>,
  ): IAutoMovieResult<
    IAutoMovieTransform,
    IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
    IAutoMovieTransform | null
  >;

  /**
   * Evaluate all physical collision shapes transformed to the supplied control values.
   */
  solids(
    values: Readonly<Record<string, number>>,
  ): IAutoMovieResult<
    readonly IAutoMoviePhysicalShape[],
    IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
    readonly IAutoMoviePhysicalShape[] | null
  >;

  /**
   * Evaluate all compiled drawn-only webs at the supplied control values, updating only
   * strips whose anchor links changed transform since the previous call.
   */
  webs(
    values: Readonly<Record<string, number>>,
    onStripUpdate?: (webId: string, strip: number) => void,
  ): IAutoMovieResult<
    Readonly<Record<string, IAutoMovieMesh>>,
    IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
    Readonly<Record<string, IAutoMovieMesh>> | null
  >;

  /**
   * Compute total mass, center of mass and rotational inertia about the axis of one
   * named public joint control, summing the driven link and its moving descendants once.
   *
   * The load is taken in the compiled layout, whatever the current values are. A control of
   * a ball gives the inertia about the axis of its own coordinate there. A joint that follows
   * the control by a law without hanging on it is not part of the load.
   */
  driveInertia(
    control: string,
  ): IAutoMovieResult<
    IAutoMovieGeometryPartPoseReader.IDriveLoad,
    IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
    null
  >;
}

export namespace IAutoMovieGeometryPartPoseReader {
  /** Aggregated inertial load carried by one joint drive at rest. */
  export interface IDriveLoad {
    /** Total carried mass in kilograms. */
    readonly mass: number;

    /** Combined center of mass of the driven subtree in model rest coordinates. */
    readonly centerOfMass: IAutoMovieVector3;

    /** Moment of inertia in kg*m^2 about the drive axis (hinge) or mass in kg (slide). */
    readonly axisInertia: number;
  }
}
