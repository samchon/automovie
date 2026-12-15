import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1NativeLaw,
} from "@automovie/interface";

/**
 * Calibration site table overriding default native station coordinates for
 * specimen-agnostic or synthetic native Mode-A setups (#5154).
 */
export interface IHumanNativeModeACalibration {
  /** Trunk wall caliper stations, millimetres. */
  readonly wall?: readonly (readonly [
    keyof IAutoMovieHumanF1NativeLaw.IFields["wall"],
    number,
  ])[];

  /** Arm caliper stations, millimetres. */
  readonly arm?: readonly (readonly [
    keyof IAutoMovieHumanF1NativeLaw.IFields["arm"],
    number,
  ])[];

  /** Station where the arm surface ends before the wrist handoff, mm. */
  readonly armEndMm?: number;

  /** Arm root rail landing offsets past `arm.knots[1]`, mm. */
  readonly armRootRails?: readonly number[];

  /** Leg caliper stations, millimetres. */
  readonly leg?: readonly (readonly [
    keyof IAutoMovieHumanF1NativeLaw.IFields["leg"],
    number,
  ])[];

  /** Leg root rail landing offset past `leg.knots[0]`, mm. */
  readonly legRootRailMm?: number;

  /** Hand and foot caliper stations, millimetres. */
  readonly extremities?: Readonly<Record<"hand" | "foot", number>>;

  /** Foot sole-plane longitudinal/transverse unit axes for toe carry stretch. */
  readonly footAxes?: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple];
}
