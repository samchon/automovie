import type { IAutoMoviePhysicalSimulationInput } from "../../../physics";

/** An explicit tracking window on the film clock. No output-rate coupling. */
export interface IAutoMovieMotionHumanSimulationWindow {
  /** First film second of the window, its frame zero. */
  start: number;

  /** Last film second. Refuse an interval incompatible with the requested step. */
  end: number;

  /**
   * Integration step in film seconds.
   *
   * @exclusiveMinimum 0
   */
  readonly step: number;

  /** One policy per participating performer, keyed by performer id. */
  readonly subjects: Readonly<Record<string, IAutoMovieMotionHumanSimulationWindow.ITracking>>;

  /**
   * Performers whose tracking is withdrawn from the window's start; none when
   * absent.
   */
  released?: readonly string[];
}

export namespace IAutoMovieMotionHumanSimulationWindow {
  /** Gains retain the physics service units. Missing support requires refusal. */
  export interface ITracking extends Pick<
    IAutoMoviePhysicalSimulationInput.IBody,
    "rootStiffness" | "rootDamping" | "maximumRootForce" | "rootTorque" | "complianceDuration" | "complianceStrength"
  >, Pick<
    IAutoMoviePhysicalSimulationInput.ITarget,
    "strength" | "jointStrength" | "releasedJointStrength" | "supportStrength" | "dynamicSegments"
  > {}
}
