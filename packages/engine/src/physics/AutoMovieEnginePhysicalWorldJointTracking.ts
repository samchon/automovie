import type {
  IAutoMovieAdvancePhysicalBalance,
  IAutoMoviePhysicalGravityTorques,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalRootTracking } from "./AutoMovieEnginePhysicalRootTracking";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import type { IAutoMovieEnginePhysicalBinding } from "./IAutoMovieEnginePhysicalBinding";
import { preparePhysicalWorldJointTracking } from "../internal/physical-world-joint-tracking/preparePhysicalWorldJointTracking";

/** The joints' phase's inputs. */
export namespace AutoMovieEnginePhysicalWorldJointTracking {
  /**
   * Drive a tracked body's dynamic joints this substep.
   *
   * Each motor gets its role's reference, its strength and its feed-forward.
   *
   * @param fixed The world, the run and its binding, and the body.
   * @returns The substep tracker: from the earlier phases' decisions, it sets
   *   the motors and returns the saturated ones at a cache instant.
   * @returns The tracker of a substep: from what its earlier phases decided for
   *   the body, it sets the joints' motors and returns the saturated ones' at a
   *   cache instant.
   */
  export function prepareTrack(
    fixed: IFixed,
  ): (scope: IScope) => IAutoMoviePhysicalSimulationInput.IDiagnostic[] {
    return preparePhysicalWorldJointTracking(fixed);
  }

  /** What no substep of the joints' phase changes. */
  export interface IFixed {
    /** The solver world. */
    world: AutoMovieEngineXpbdWorld;

    /** The run's input. */
    input: IAutoMoviePhysicalSimulationInput.IInput;

    /** The run's binding. */
    bound: IAutoMovieEnginePhysicalBinding;

    /** The body. */
    body: IAutoMoviePhysicalSimulationInput.IBody;
  }

  /** What the joints' phase reads of the substep. */
  export interface IScope {
    /** The enclosing cache interval. */
    step: number;

    /** Each body's recovery state. */
    recovery: Readonly<Record<string, IAutoMoviePhysicalRecoveryState>>;

    /** The substep's local second. */
    time: number;

    /** The body's sampled target. */
    target: IAutoMoviePhysicalSimulationInput.ITarget;

    /** Its target at the balance's effort. */
    effort: IAutoMoviePhysicalSimulationInput.ITarget;

    /** Its authored goals. */
    authoredGoals: Readonly<
      Record<string, IAutoMovieSamplePhysicalTarget.IResult>
    >;

    /** Its goals, played or authored. */
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>;

    /** Its dynamically owned segments. */
    dynamic: readonly string[];

    /** The internal actuation's accumulated moments, in profile joint order. */
    actuation: readonly (IAutoMovieVector3 | undefined)[] | undefined;

    /** The balance's assessment, if it ran. */
    assessment: IAutoMovieAdvancePhysicalBalance.IResult | undefined;

    /** What the root's tracking left the joints. */
    rooted: AutoMovieEnginePhysicalRootTracking.IResult;

    /** The gravity compensation's joint moments. */
    gravity: IAutoMoviePhysicalGravityTorques.IResult;
  }
}
