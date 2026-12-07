import {
  IAutoMovieActionCall,
  IAutoMovieCameraAction,
  IAutoMovieConstraintViolation,
  type IAutoMovieEnginePerformShotActionPlan,
  type IAutoMovieEnginePerformShotGateContext,
  type IAutoMovieObjectMotionGate,
} from "@automovie/interface";

import { gateAuthoredObjectMotions as gateAuthoredObjectMotionsImplementation } from "../internal/film-shared/gateAuthoredObjectMotions";
import { gatePerformShotStageAction as gatePerformShotStageActionImplementation } from "../internal/film-shared/gatePerformShotStageAction";

/** Gate authored object motions and stage actions before a shot compiles. */
export namespace AutoMovieEngineGate {
  /**
   * Admit shot-authored transform clips for staged nodes and prop joints.
   *
   * Require unique node and clip IDs, one writer per channel, and keys in
   * `[0, duration]` . Refuse performer targets and cubic splines.
   *
   * For a bound prop profile, inspect driven travel at clock endpoints,
   * authored keys, interpolation extrema and one-sided key boundaries. The
   * bound covers directly interpolated channels. Nonlinear driver combinations
   * may have additional extrema.
   *
   * @param gate The clips, the staged scene and what the shot already drives.
   * @returns The violations, empty when every clip is admitted.
   */
  export function gateAuthoredObjectMotions(
    gate: IAutoMovieObjectMotionGate,
  ): IAutoMovieConstraintViolation[] {
    return gateAuthoredObjectMotionsImplementation(gate);
  }

  /**
   * Admit a non-frame stage action and record passing launch and attachment
   * jobs.
   *
   * Locomotion needs an admitted gait and horizontal travel. Launch needs
   * positive speed, a staged projectile and a distinct resolved aim. Hit
   * recoil targets a staged node or bone. Reaction force, hit force and emote
   * intensity stay in `[0, 1]` .
   *
   * Enact needs a nonblank clip ID. Look, reach, point and strike need a
   * resolved target. Reach, point and strike need a bendable named arm.
   * Attachment needs a distinct rigged parent, a valid bone and an optional
   * finite rigid offset.
   *
   * @param context The shot's staged tables and collector.
   * @param plan The plan being built; passing launches and attachments join it.
   * @param action The non-`frame` action.
   * @param actors The actor ids the action names.
   * @param index Position of the action in the performing action list.
   */
  export function gatePerformShotStageAction(
    context: IAutoMovieEnginePerformShotGateContext,
    plan: IAutoMovieEnginePerformShotActionPlan,
    action: Exclude<IAutoMovieActionCall, IAutoMovieCameraAction>,
    actors: readonly string[],
    index: number,
  ): void {
    gatePerformShotStageActionImplementation(
      context,
      plan,
      action,
      actors,
      index,
    );
  }
}
