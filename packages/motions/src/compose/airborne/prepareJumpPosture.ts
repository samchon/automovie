import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanJumpAirborne,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { jumpAirborneTurning } from "./jumpAirborneTurning";
import { prepareJumpFlight } from "./prepareJumpFlight";
import type { IJumpAirborneShape } from "./jumpAirborne";
import type { IJumpAirborneTurningTurning } from "./jumpAirborneTurning";
import type { IHumanPosturePreparationPlaced } from "../../posture/internal/IHumanPosturePreparationPlaced";
import { humanPosturePreparationArticulated } from "../../posture/internal/humanPosturePreparationArticulated";
import type { IPrepareJumpFlightReader } from "./prepareJumpFlight";

/*
 * Construct the actual jump phase dispatcher and its free-flight reader. The
 * middle branch owns the copied ballistic coefficients and the genuine
 * immutable foot-curve construction; supplied before/after writers execute
 * strictly outside that branch.
 * Parameter body: Native unchanged body used by this plan.
 * Parameter model: Its actual physical mass model.
 * Parameter shape: Achieved endpoints and fixed heading of this same jump.
 * Parameter phase: The original local phase times, seconds, and ballistic metre
 * coefficients.
 * Parameter rotation: Actual requested turns, delegated unchanged to jumpAirborne.
 * Parameter ground: Original push and landing writers and their native bare-display
 * fit producers.
 * Parameter touchdownRequirement: The optional geometry requirement for a planted
 * rotating jump.
 * Returns: The public posture dispatcher, the turning declarations and the
 * event-prepared display source.
 */
export function prepareJumpPosture(
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieResolveCenterOfMass.IModel,
  shape: IJumpAirborneShape,
  phase: IPrepareJumpPostureFlight,
  rotation: IAutoMovieMotionHumanJumpAirborne.IRotation | undefined,
  ground: IPrepareJumpPostureGround,
  touchdownRequirement?: IAutoMovieMotionHumanFlight.ITouchdown,
): IPrepareJumpPostureConstruction {
  const flight: IPrepareJumpFlightReader = prepareJumpFlight(
    body,
    model,
    shape,
    phase.flightSeconds,
  );
  const turning: IJumpAirborneTurningTurning = jumpAirborneTurning(
    rotation,
    phase.from,
    phase.to,
    phase.duration,
    phase.settled,
    touchdownRequirement,
  );
  const fixed: IPrepareJumpPosturePhase = {
    from: turning.from,
    to: turning.to,
    duration: phase.duration,
    flightSeconds: phase.flightSeconds,
  };
  const centre: IAutoMovieVector3 = { ...phase.centre };
  const launch: IAutoMovieVector3 = { ...phase.launch };
  /*
   * Preserve the exact touchdown evaluation and arithmetic of the native COM
   * law: the flight's posture at a second and its solve.
   */
  const placedAt: (
    ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
  ) => IHumanPosturePreparationPlaced = (
    t: number,
    _channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3],
  ): IHumanPosturePreparationPlaced => {
    const u: number = t === fixed.to ? fixed.flightSeconds : t - fixed.from;
    const at: IAutoMovieVector3 = {
      x: centre.x + launch.x * u,
      y:
        centre.y + launch.y * u - 0.5 * AutoMovieEngineGravity.STANDARD * u * u,
      z: centre.z + launch.z * u,
    };
    return turning.turned(
      flight(u / fixed.flightSeconds, at, resolution, projection),
      t,
    );
  };
  /*
   * The flight's posture at a second as the articulation its placed solve
   * reached, so a reader of the plan evaluates it by forward kinematics alone.
   */
  const flying: IAutoMovieMotionHumanActionPlan["posture"] = (
    ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
  ): IAutoMovieMotionHumanPosture =>
    humanPosturePreparationArticulated(placedAt(...args));
  const posture: IAutoMovieMotionHumanActionPlan["posture"] = (
    seconds: number,
    _channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3],
  ): IAutoMovieMotionHumanPosture => {
    const t: number = Math.min(fixed.duration, Math.max(0, seconds));
    if (t <= fixed.from)
      return ground.pushing(t, prepareHumanPoseResolution(resolution));
    if (t <= fixed.to) return flying(t, undefined, resolution, projection);
    return turning.landed(
      ground.landed(t, prepareHumanPoseResolution(resolution)),
      t,
    );
  };
  return { posture, declared: turning.declared };
}

/*
 * Numeric facts of the actual owned dispatch and its unchanged plan surface.
 */

/*
 * Original local clock coefficients of the actual native middle branch.
 */
export interface IPrepareJumpPosturePhase {
  /*
   * Push endpoint, action-local seconds.
   */
  from: number;
  /*
   * Touchdown, action-local seconds.
   */
  to: number;
  /*
   * Complete action duration, seconds.
   */
  duration: number;
  /*
   * Physical flight seconds dividing the local elapsed time into share.
   */
  flightSeconds: number;
}

/*
 * The phase with the flight's ballistic start and the landing's end, as the
 * jump hands them over.
 */
export interface IPrepareJumpPostureFlight extends IPrepareJumpPosturePhase {
  /*
   * The centre of mass at take-off, world metres.
   */
  centre: IAutoMovieVector3;

  /*
   * The centre's take-off velocity, metres a second.
   */
  launch: IAutoMovieVector3;

  /*
   * Where the landing's absorption ends, action-local seconds.
   */
  settled: number;
}
/*
 * The posture dispatcher, airborne declarations and display source for one jump.
 */
export interface IPrepareJumpPostureConstruction {
  /*
   * Actual full-phase posture callback, before error location.
   */
  posture: IAutoMovieMotionHumanActionPlan["posture"];
  /*
   * Original requested flight and handed-back airborne callback.
   */
  declared: Pick<
    IAutoMovieMotionHumanActionPlan,
    "flight" | "airborne"
  >;
}

/*
 * The ground writers and exact same-instant fit producers for the same jump.
 */
export interface IPrepareJumpPostureGround {
  /*
   * The push's posture at an action second.
   */
  pushing(
    seconds: number,
    read: IAutoMoviePoseResolution.Getter,
  ): IAutoMovieMotionHumanPosture;

  /*
   * The landing's posture at an action second.
   */
  landed(
    seconds: number,
    read: IAutoMoviePoseResolution.Getter,
  ): IAutoMovieMotionHumanPosture;
}

/*
 * Own placement's original exact refusal-location wrapper, without sampling.
 */
export function prepareJumpPostureLocated(
  source: IAutoMovieMotionHumanActionPlan["posture"],
  where: IAutoMovieMotionHumanRefusal.IWhere,
): IAutoMovieMotionHumanActionPlan["posture"] {
  const placed: IAutoMovieMotionHumanActionPlan["posture"] = (
    seconds: number,
    channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3],
    evaluation?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[4],
  ): IAutoMovieMotionHumanPosture =>
    AutoMovieMotionHumanRefusal.located(
      where,
      (): IAutoMovieMotionHumanPosture =>
        source(seconds, channels, resolution, projection, evaluation),
    );
  return placed;
}
