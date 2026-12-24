import type {
  IAutoMoviePhysicalMaterial,
  IAutoMoviePhysicalSimulationInput,
} from "../../../physics";

/**
 * An explicit tracking window on the film clock. No output-rate coupling.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanSimulationWindow {
  /** First film second of the window, its frame zero. */
  readonly start: number;

  /** Last film second. A stepped window must span a whole number of steps. */
  readonly end: number;

  /**
   * Integration step in film seconds.
   *
   * @exclusiveMinimum 0
   */
  readonly step: number;

  /** Gravity, support domain and explicit solver budgets for this window. */
  readonly world: IAutoMovieMotionHumanSimulationWindow.IWorld;

  /** One policy per participating performer, keyed by performer id. */
  readonly subjects: Readonly<Record<string, IAutoMovieMotionHumanSimulationWindow.ITracking>>;

  /**
   * Withdraw tracking at the start for these performers. Omit for none.
   *
   * A performer released here cannot also request release on contact.
   */
  readonly released?: readonly string[];
}

export namespace IAutoMovieMotionHumanSimulationWindow {
  /**
   * Physical settings independent of the participating bodies.
   *
   * The window supplies the duration and step. Preserve the solver's units
   * and limits and refuse an absent floor domain before allocating frames.
   */
  export interface IWorld extends Readonly<Pick<
    IAutoMoviePhysicalSimulationInput.IInput,
    | "gravity"
    | "floor"
    | "floorBounds"
    | "maximumSteps"
    | "maximumSegments"
    | "substeps"
    | "checkpointEvery"
    | "yieldEvery"
  >> {}

  /** Gains retain the physics service units. Missing support requires refusal. */
  export interface ITracking extends Pick<
    IAutoMoviePhysicalSimulationInput.IBody,
    "rootStiffness" | "rootDamping" | "maximumRootForce" | "rootTorque" | "complianceDuration" | "complianceStrength"
  >, Pick<
    IAutoMoviePhysicalSimulationInput.ITarget,
    "strength" | "jointStrength" | "supportStrength" | "dynamicSegments"
  > {
    /**
     * Contact materials for a rigid model without a physical profile.
     * Match each solid's `material` to exactly one id. Refuse missing or
     * duplicate bindings and attempts to override an existing profile.
     */
    readonly materials?: readonly IAutoMoviePhysicalMaterial[];

    /** Omit to keep tracking through contacts. */
    readonly releaseOnContact?: IAutoMovieMotionHumanSimulationWindow.IRelease;
    /** Post-release gains belong to the contact trigger. */
    readonly releasedJointStrength?: never;
  }

  /**
   * Withdraw tracking on the first positive impulse between the named sets.
   *
   * Both endpoints are inclusive local seconds. Local zero is the start of
   * this simulation window. Withdrawal is irreversible within the window.
   */
  export interface IRelease extends Readonly<
    Pick<IAutoMoviePhysicalSimulationInput.IBodyReleaseOnContact, "start" | "end" | "otherBody">
  > {
    /** Shape ids on the performer receiving the impulse. */
    readonly shapes: readonly string[];
    /** Contacting shape ids on the other body. */
    readonly otherShapes: readonly string[];
    /**
     * Replace the joint strength fractions after contact.
     *
     * Omission preserves existing joint overrides. With a replacement map,
     * unlisted joints have zero strength. Each fraction must lie in [0, 1].
     */
    readonly releasedJointStrength?: Readonly<Record<string, number>>;
  }
}
