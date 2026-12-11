import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieHumanPostureRotation,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanJumpAirborne,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPosturePreparationArticulated } from "../body-kinematics/humanPosturePreparationArticulated";
import type { IHumanPosturePreparationPlaced } from "./IHumanPosturePreparationPlaced";
import type { IJumpAirborneShape } from "./IJumpAirborneShape";
import type { IJumpAirborneTurningReaders } from "./IJumpAirborneTurningReaders";
import type { IJumpAirborneTurningTurning } from "./IJumpAirborneTurningTurning";
import type { IPrepareJumpFlightReader } from "./IPrepareJumpFlightReader";
import type { IPrepareJumpPostureConstruction } from "./IPrepareJumpPostureConstruction";
import type { IPrepareJumpPostureFlight } from "./IPrepareJumpPostureFlight";
import type { IPrepareJumpPostureGround } from "./IPrepareJumpPostureGround";
import type { IPrepareJumpPosturePhase } from "./IPrepareJumpPosturePhase";
import { prepareJumpAirborneTurning } from "./prepareJumpAirborneTurning";
import { prepareJumpFlight } from "./prepareJumpFlight";

/**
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
  /**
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
  /**
   * The posture at a time with the flight's rotation. In flight it is the
   * articulation its placed solve reached, so a reader of the plan evaluates
   * it by forward kinematics alone.
   */
  function preparePosture({
    flown,
    landed,
  }: IJumpAirborneTurningReaders = {
    flown: (
      value: IHumanPosturePreparationPlaced,
    ): IHumanPosturePreparationPlaced => value,
    landed: (
      value: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => value,
  }): IAutoMovieMotionHumanActionPlan.Read {
    return (t: number): IAutoMovieMotionHumanPosture => {
      const held: number = Math.min(end, Math.max(0, t));
      if (held < start) return ground.pushing(held);
      if (held < touchdown)
        return humanPosturePreparationArticulated(flown(placed(held), held));
      return landed(ground.landed(held), held);
    };
  }
  function prepareTurned(
    turn: (t: number) => IAutoMovieHumanPostureRotation,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanActionPlan.Read,
    IAutoMovieMotionError,
    null
  > {
    const admitted: ReturnType<IJumpAirborneTurningTurning["turned"]> =
      turning.turned(turn);
    return admitted.success
      ? { ...admitted, value: preparePosture(admitted.value) }
      : admitted;
  }
  return {
    posture: preparePosture(),
    declared:
      turning.flight === undefined
        ? {}
        : { flight: turning.flight, airborne: prepareTurned },
  };
}
