import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAnkleRidePedalFootTurn } from "./prepareAnkleRidePedalFootTurn";
import type { IAnkleRidePedalFootTurn } from "./IAnkleRidePedalFootTurn";

/**
 * A foot goal turned toes-down about its contact until its ankle is within the
 * leg's reach of the hip with the knee `knee` bent, no further than `ankling`:
 * a cyclist's ankle through the bottom of the stroke (`HumanMountRider.ankled`,
 * which supplies the rider's bounds).
 *
 * The turn is solved in closed form. Turning the foot by `t` about its across
 * axis `a` through the ball keeps the ball and swings the ankle, so with `d`
 * the hip-to-ball vector and `w` the ankle-to-ball vector the squared reach is
 * `|d - R(t) w|^2 = K - 2 (P cos t + Q sin t)` by Rodrigues' rotation formula,
 * where `P = d.w - (d.a)(a.w)`, `Q = d.(a x w)` and `K = |d|^2 + |w|^2 -
 * 2 (d.a)(a.w)`. The foot turns the way the reach first shortens (the sign of
 * `Q`), and the least turn that brings the ankle to the bent reach is
 * `phi - acos(E / M)`, with `M cos phi = P`, `M sin phi = |Q|` and
 * `E = (K - reach^2) / 2`.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter knee: The knee flexion the leg keeps, degrees.
 * Parameter ankling: The furthest the foot points down, degrees.
 * Returns: The reader of the goal, turned about the ball of the foot where the
 * leg would run short, the goal itself where it reaches, from the foot's goal
 * on its pedal, the hip joint (world metres) and the rotation a foot whose
 * goal leaves its turn free stands with: level, facing as the body does.
 */
export function prepareAnkleRidePedalFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  knee: number,
  ankling: number,
): (
  goal: IAutoMovieHumanLimbGoal,
  hip: IAutoMovieVector3,
  level: IAutoMovieQuaternion,
) => IAutoMovieHumanLimbGoal {
  const read: ReturnType<typeof prepareAnkleRidePedalFootTurn> =
    prepareAnkleRidePedalFootTurn(body, side, knee, ankling);
  return (
    goal: IAutoMovieHumanLimbGoal,
    hip: IAutoMovieVector3,
    level: IAutoMovieQuaternion,
  ): IAutoMovieHumanLimbGoal => {
    const turn: IAnkleRidePedalFootTurn = read(goal, hip, level);
    return turn.placement.point === goal.point
      ? goal
      : { ...goal, ...turn.placement };
  };
}
