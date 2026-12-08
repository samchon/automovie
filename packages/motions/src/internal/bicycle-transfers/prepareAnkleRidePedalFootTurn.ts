import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { LEFT } from "../reference-frames/LEFT";
import type { IAnkleRidePedalFootTurn } from "./IAnkleRidePedalFootTurn";

/**
 * The turn `ankleRidePedalFoot` gives a foot goal, with the shortfall of the
 * straight leg it leaves (the reach test of a two-bone chain: the target lies
 * beyond the chain's length, as `IKTwoBoneJob` reports it unreached).
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter knee: The knee flexion the leg keeps, degrees.
 * Parameter ankling: The furthest the foot points down, degrees.
 * Returns: The reader of the turn, the turned placement and the shortfall,
 * from the foot's goal on its pedal, the hip joint (world metres) and the
 * rotation of a foot whose goal leaves its turn free.
 */
export function prepareAnkleRidePedalFootTurn(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  knee: number,
  ankling: number,
): (
  goal: IAutoMovieHumanLimbGoal,
  hip: IAutoMovieVector3,
  level: IAutoMovieQuaternion,
) => IAnkleRidePedalFootTurn {
  const length: number = body.measure.thigh + body.measure.shank;
  const reach: number = length * Math.cos((knee * Math.PI) / 360);
  const reach2: number = reach * reach;
  const most: number = (ankling * Math.PI) / 180;
  const footBall: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    "ball",
  )();
  return (
    goal: IAutoMovieHumanLimbGoal,
    hip: IAutoMovieVector3,
    level: IAutoMovieQuaternion,
  ): IAnkleRidePedalFootTurn => {
    const rotation: IAutoMovieQuaternion = goal.rotation ?? level;

  // A foot on a pedal bears on its ball, whether or not its goal says what
  // it turns about.
    const contact: IAutoMovieVector3 = goal.contact ?? footBall;
    const w: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      contact,
    );
    const ball: IAutoMovieVector3 = AutoMovieEngineVector3.add(goal.point, w);
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(rotation, LEFT),
    );
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(ball, hip);
    const aw: number = AutoMovieEngineVector3.dot(across, w);
    const da: number = AutoMovieEngineVector3.dot(d, across);
    const P: number = AutoMovieEngineVector3.dot(d, w) - da * aw;
    const Q: number = AutoMovieEngineVector3.dot(
      d,
      AutoMovieEngineVector3.cross(across, w),
    );
    const K: number =
    AutoMovieEngineVector3.dot(d, d) +
    AutoMovieEngineVector3.dot(w, w) -
    2 * da * aw;
  // The squared hip-to-ankle distance after a turn of `t` radians toward
  // the shortening side.
    const sign: number = Q > 0 ? 1 : -1;
    const q: number = Math.abs(Q);
    function squared(t: number): number {
      return K - 2 * (P * Math.cos(t) + q * Math.sin(t));
    }
    function result(degrees: number): IAnkleRidePedalFootTurn {
      const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle(across)(degrees),
        rotation,
      );
      const distance: number = Math.sqrt(
        Math.max(0, squared((Math.abs(degrees) * Math.PI) / 180)),
      );
      return {
        degrees,
        placement: {
          point: AutoMovieEngineVector3.subtract(
            ball,
            AutoMovieEngineQuaternion.rotateVector(turned, contact),
          ),
          rotation: turned,
          contact,
        },
        shortfall: Math.max(0, distance - length),
        distance,
        length,
        reach,
      };
    }
    if (squared(0) <= reach2) {
      const distance: number = Math.sqrt(Math.max(0, squared(0)));
      return {
        degrees: 0,
        placement: { point: goal.point, rotation, contact },
        shortfall: Math.max(0, distance - length),
        distance,
        length,
        reach,
      };
    }
    if (squared(most) > reach2) return result(sign * ankling);

  // The first turn whose ankle comes to the bent reach: the reach shortens
  // from no turn until `phi`, and the bent reach falls inside that stretch.
    const M: number = Math.hypot(P, q);
    const phi: number = Math.atan2(q, P);
    const E: number = (K - reach2) / 2;
    const t: number = phi - Math.acos(Math.min(1, Math.max(-1, E / M)));
    return result((sign * Math.min(most, Math.max(0, t)) * 180) / Math.PI);
  };
}
