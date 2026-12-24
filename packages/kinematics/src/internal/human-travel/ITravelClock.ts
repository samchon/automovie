import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

export interface ITravelClock {
  /** Ordered local clocks for routes with changes of heading or waypoints. */
  readonly spans?: readonly ITravelClock[];
  /** Signed yaw in degrees for two alternating placements about a fixed station. */
  readonly turn?: number;
  /** Fraction of a two-step running stride spent on one supporting foot. */
  readonly duty?: number;
  /** Direction in the chest frame for a leading step and closing step. */
  readonly together?: { x: number; z: number };
  /** The body keeps moving while both feet bear, and shifts its weight before the first step and after the last contact. */
  readonly continuous?: boolean;
  readonly armSwing?: number;
  readonly elbows?: number;
  /** Mean pelvis drop in metres for a crouched walk (positive lowers root). */
  readonly pelvisDrop?: number;
  /** Heel elevation in degrees about the ball of the foot for tiptoe gaits. */
  readonly heels?: number;
  /**
   * Authored arm carriage for styled gaits in degrees: shoulder swing, elbow flexion and
   * elbow swing. The shoulders swing about `flexion` and are held out by `abduction`.
   */
  readonly arms?: {
    readonly shoulder: number;
    readonly elbow: number;
    readonly swing: number;
    readonly flexion?: number;
    readonly abduction?: number;
  };
  readonly entry: IAutoMovieRigidTransform;
  readonly exit: IAutoMovieRigidTransform;
  readonly seconds: number;
  readonly period: number;
  readonly lift: number;
  /** Peak lift constrained by the measured unloaded ankle at trailing toe-off. */
  readonly delayedLift?: boolean;
  readonly advance: number;
  /** Blocking witness retained alongside a feasible moving preview prefix. */
  readonly refusal?: {
    readonly finding: Registry.IRelative<string>;
    readonly motion: Motion.IPlacedError;
  };
  // World route stations, before applying the rig's individual ankle offsets.
  readonly footfalls: readonly {
    readonly leave: number;
    readonly time: number;
    /** Exact rational fractions `[num, den]` of `seconds` for single-rounded film timestamps. */
    readonly leaveFraction?: readonly [number, number];
    readonly timeFraction?: readonly [number, number];
    readonly side: AutoMovieHumanSide;
    readonly point: IAutoMovieVector3;
  }[];
}
