import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanJumpAirborne,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareJumpAirborneTurning } from "./jumpAirborneTurning";
import type { IJumpAirborneTurningReaders } from "./jumpAirborneTurning";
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
    phase.flightEnd,
  );
  const turning: IJumpAirborneTurningTurning = prepareJumpAirborneTurning(
    body,
    rotation,
    phase.takeoff,
    phase.touchdown,
    phase.end,
    phase.settled,
    touchdownRequirement,
  );
  const { start, end: touchdown }: IJumpAirborneTurningTurning = turning;
  const { end, flightEnd }: IPrepareJumpPosturePhase = phase;
  const centre: IAutoMovieVector3 = { ...phase.centre };
  const launch: IAutoMovieVector3 = { ...phase.launch };
  const fall: number = 0.5 * AutoMovieEngineGravity.STANDARD;
  /*
   * The arithmetic of the native COM law: the flight's posture at a time and
   * its solve.
   */
  function placed(t: number): IHumanPosturePreparationPlaced {
    const flown: number = t - start;
    return flight(flown / flightEnd, {
      x: centre.x + launch.x * flown,
      y: centre.y + launch.y * flown - fall * flown * flown,
      z: centre.z + launch.z * flown,
    });
  }
  /*
   * The posture at a time with the flight's rotation. In flight it is the
   * articulation its placed solve reached, so a reader of the plan evaluates
   * it by forward kinematics alone.
   */
  function prepareTurned(
    turn: ((t: number) => IAutoMovieHumanPostureRotation) | undefined,
  ): (t: number) => IAutoMovieMotionHumanPosture {
    const { flown, landed }: IJumpAirborneTurningReaders = turning.turned(turn);
    return (t: number): IAutoMovieMotionHumanPosture => {
      const held: number = Math.min(end, Math.max(0, t));
      if (held < start) return ground.pushing(held);
      if (held < touchdown)
        return humanPosturePreparationArticulated(flown(placed(held), held));
      return landed(ground.landed(held), held);
    };
  }
  return {
    posture: prepareTurned(undefined),
    declared:
      turning.flight === undefined
        ? {}
        : { flight: turning.flight, airborne: prepareTurned },
  };
}

/*
 * Numeric facts of the actual owned dispatch and its unchanged plan surface.
 */

/*
 * Original local clock coefficients of the actual native middle branch.
 */
export interface IPrepareJumpPosturePhase {
  /*
   * Take-off, the push's endpoint, action-local seconds.
   */
  takeoff: number;
  /*
   * Touchdown, action-local seconds.
   */
  touchdown: number;
  /*
   * The action's end, seconds.
   */
  end: number;
  /*
   * The physical flight's end, seconds since take-off.
   */
  flightEnd: number;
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
   * The push's posture at the action's time.
   */
  pushing(t: number): IAutoMovieMotionHumanPosture;

  /*
   * The landing's posture at the action's time.
   */
  landed(t: number): IAutoMovieMotionHumanPosture;
}

/*
 * Own placement's original exact refusal-location wrapper, without sampling.
 */
export function prepareJumpPostureLocated(
  source: IAutoMovieMotionHumanActionPlan["posture"],
  where: IAutoMovieMotionHumanRefusal.IWhere,
): IAutoMovieMotionHumanActionPlan["posture"] {
  return (
    t: number,
    channels?: readonly AutoMovieMotionHumanChannel[],
    projection?: IAutoMovieMotionHumanPosture.Projection,
    evaluation?: IAutoMovieMotionHumanEvaluation,
  ): IAutoMovieMotionHumanPosture =>
    AutoMovieMotionHumanRefusal.located(
      where,
      (): IAutoMovieMotionHumanPosture =>
        source(t, channels, projection, evaluation),
    );
}
