import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanToesOnFloorBend } from "./prepareHumanToesOnFloorBend";

/**
 * A leg row whose foot bends its toes onto its support: the row's own
 * posture, with the toes extended by `bend` for the foot the row's goal
 * places.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Parameter leg: The leg row.
 * Parameter floor: The support's height under a ball, world metres, by the ankle
 * the goal places.
 * Returns: The row, its write bending the toes.
 */
export function prepareHumanToesOnFloorRow(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  leg: IAutoMovieMotionHumanPrimitive,
  floor: (ankle: IAutoMovieVector3) => number,
): IAutoMovieMotionHumanPrimitive {
  const bend: ReturnType<typeof prepareHumanToesOnFloorBend> =
    prepareHumanToesOnFloorBend(body, side);
  const goalOf: (
    written: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieHumanLimbGoal | undefined =
    side === "left"
      ? (written) => written.limbs.leftLeg
      : (written) => written.limbs.rightLeg;
  const bent: (
    written: IAutoMovieMotionHumanPosture,
    toes: number,
  ) => IAutoMovieMotionHumanPosture =
    side === "left"
      ? (written, toes) => ({
          ...written,
          joints: { ...written.joints, leftToes: [toes, 0, 0] },
        })
      : (written, toes) => ({
          ...written,
          joints: { ...written.joints, rightToes: [toes, 0, 0] },
        });
  return {
    ...leg,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      before?: ((t: number) => IAutoMovieMotionHumanPosture),
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const written: IAutoMovieMotionHumanPosture = leg.write(
        posture,
        t,
        before,
        projection,
      );
      const goal: IAutoMovieHumanLimbGoal | undefined = goalOf(written);
      if (goal?.rotation === undefined) return written;
      const toes: number = bend(
        { ankle: goal.point, rotation: goal.rotation },
        floor(goal.point),
      );
      return toes > 0 ? bent(written, toes) : written;
    },
  };
}
