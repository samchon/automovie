import { endPhysicalDisturbanceBranches } from "../internal/physical-disturbance/endPhysicalDisturbanceBranches";
import { exitPhysicalDisturbanceBranches } from "../internal/physical-disturbance/exitPhysicalDisturbanceBranches";
import { pushPhysicalDisturbanceBranches } from "../internal/physical-disturbance/pushPhysicalDisturbanceBranches";
import { touchdownPhysicalDisturbanceBranches } from "../internal/physical-disturbance/touchdownPhysicalDisturbanceBranches";
import { triggerPhysicalDisturbanceBranches } from "../internal/physical-disturbance/triggerPhysicalDisturbanceBranches";
import type { AutoMovieEnginePhysicalDisturbanceResponse } from "./AutoMovieEnginePhysicalDisturbanceResponse";

/**
 * The branch points of a disturbance response being laid.
 *
 * Each moves the response on from the instant it is reached.
 */
export namespace AutoMovieEnginePhysicalDisturbanceBranches {
  /**
   * Apply a push: the velocity's jump, then the state's own test.
   *
   * In single support the footstep is rechecked and, if it moves, replanned.
   *
   * @param scope The response, at the push.
   * @returns The response after the push, fallen when it fell there.
   */
  export function push(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
  ): AutoMovieEnginePhysicalDisturbanceResponse.IResponse {
    return pushPhysicalDisturbanceBranches(scope);
  }

  /**
   * The trigger: the step out of a fall.
   *
   * @param scope The response, at the trigger.
   * @returns The response after the trigger, fallen when it fell there.
   */
  export function trigger(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
  ): AutoMovieEnginePhysicalDisturbanceResponse.IResponse {
    return triggerPhysicalDisturbanceBranches(scope);
  }

  /**
   * The touchdown: the transfer to standing.
   *
   * @param scope The response, at the touchdown.
   * @returns The response after the touchdown.
   */
  export function touchdown(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
  ): AutoMovieEnginePhysicalDisturbanceResponse.IResponse {
    return touchdownPhysicalDisturbanceBranches(scope);
  }

  /**
   * The transfer to standing's exit test, then its exit.
   *
   * @param scope The response, at the transfer's end.
   * @returns The response after the test or the exit.
   */
  export function exit(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
  ): AutoMovieEnginePhysicalDisturbanceResponse.IResponse {
    return exitPhysicalDisturbanceBranches(scope);
  }

  /**
   * The standing cubic's end: its target at rest.
   *
   * @param scope The response, at the standing cubic's end.
   * @returns The response after it.
   */
  export function end(
    scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse,
  ): AutoMovieEnginePhysicalDisturbanceResponse.IResponse {
    return endPhysicalDisturbanceBranches(scope);
  }
}
