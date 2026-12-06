import type {
  IAutoMovieCollectPhysicalSupports,
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalance } from "./AutoMovieEnginePhysicalBalance";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import type { IAutoMovieEnginePhysicalBinding } from "./IAutoMovieEnginePhysicalBinding";
import { preparePhysicalWorldBalanceTracking } from "../internal/physical-world-balance-tracking/preparePhysicalWorldBalanceTracking";

/** The balance phase's inputs. */
export namespace AutoMovieEnginePhysicalWorldBalanceTracking {
  /**
   * Prepare a tracked body's balance (`AutoMovieEnginePhysicalSimulation.prepareTrackWorld`): the authored
   * command the plan phases follow, and the controller's assessment on the
   * body's measured supports.
   *
   * @param fixed The world, the run and its binding, the body and its place.
   * @returns The stage of a cache interval's authored targets, which returns the
   *   reader of one substep's assessment, absent while the root is not dynamic,
   *   the body has no balance or its target no strength. The caller keeps the
   *   assessment's state and its actuation.
   */
  export function prepareTrack(
    fixed: AutoMovieEnginePhysicalWorldBalanceTracking.IFixed,
  ): (
    authoredAt: (
      t: number,
    ) => Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
  ) => (
    moment: AutoMovieEnginePhysicalWorldBalanceTracking.IMoment,
  ) => AutoMovieEnginePhysicalBalance.IAdvanceResult | undefined {
    return preparePhysicalWorldBalanceTracking(fixed);
  }

  /** What every substep of a body's balance shares. */
  export interface IFixed {
    /** The solver world. */
    world: AutoMovieEngineXpbdWorld;

    /** The run's input. */
    input: IAutoMoviePhysicalSimulationInput.IInput;

    /** The run's binding. */
    bound: IAutoMovieEnginePhysicalBinding;

    /** The body. */
    body: IAutoMoviePhysicalSimulationInput.IBody;

    /** The body's place in the binding. */
    at: number;

    /** The substep, seconds. */
    dt: number;
  }

  /** What the balance phase reads of the substep. */
  export interface IMoment {
    /** The body's recovery state, absent before its first tracked substep. */
    state: Readonly<IAutoMoviePhysicalRecoveryState> | undefined;

    /** The solver's contact receipts. */
    contacts: readonly IAutoMovieContactReceipt[];

    /** The substep's local time, seconds. */
    t: number;

    /** Its sampled target. */
    target: IAutoMoviePhysicalSimulationInput.ITarget;

    /** Its authored goals. */
    authoredGoals: Readonly<
      Record<string, IAutoMovieSamplePhysicalTarget.IResult>
    >;

    /** Whether its root is dynamically owned. */
    rootDynamic: boolean;

    /** The internal actuation's accumulated moments, in profile joint order. */
    actuation: (IAutoMovieVector3 | undefined)[] | undefined;

    /** The balance pattern's measured supports. */
    balanceSupports: IAutoMovieCollectPhysicalSupports.ISupport[];
  }
}
