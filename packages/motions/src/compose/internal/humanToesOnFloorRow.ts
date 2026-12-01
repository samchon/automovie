import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanToesOnFloorBend } from "./humanToesOnFloorBend";

/*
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
export function humanToesOnFloorRow(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  leg: IAutoMovieMotionHumanPrimitive,
  floor: (ankle: IAutoMovieVector3) => number,
): IAutoMovieMotionHumanPrimitive {
  return {
    ...leg,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      before?: Parameters<IAutoMovieMotionHumanPrimitive["write"]>[2],
      resolution?: Parameters<IAutoMovieMotionHumanPrimitive["write"]>[3],
      projection?: Parameters<IAutoMovieMotionHumanPrimitive["write"]>[4],
    ): IAutoMovieMotionHumanPosture => {
      const written: IAutoMovieMotionHumanPosture = leg.write(
        posture,
        t,
        before,
        resolution,
        projection,
      );
      const goal: IAutoMovieHumanLimbGoal | undefined =
        written.limbs[`${side}Leg`];
      if (goal?.rotation === undefined) return written;
      const toes: number = humanToesOnFloorBend(
        body,
        side,
        { ankle: goal.point, rotation: goal.rotation },
        floor(goal.point),
      );
      return toes > 0
        ? {
            ...written,
            joints: { ...written.joints, [`${side}Toes`]: [toes, 0, 0] },
          }
        : written;
    },
  };
}
