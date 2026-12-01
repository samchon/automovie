import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanRise,
} from "@automovie/interface";

import { humanLegGoal } from "./AutoMovieMotionHumanLeg";
import { humanRiseFoot } from "./humanRiseFoot";

/*
 * The legs of a rise: each foot's goal on its raised placement, planted, with
 * the toes bent back flat on the floor.
 * Parameter props: The body, the flat stance, the window in seconds since the
 * action's start and the heels' raise in degrees at a second.
 * Returns: One primitive per leg.
 */
export function humanRiseLegs(
  props: IAutoMovieMotionHumanRise.ILegsProps,
): IAutoMovieMotionHumanPrimitive[] {
  return (["left", "right"] as const).map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanPrimitive => ({
      channels: [`${side}Leg`],
      reads: ["root", `${side}Leg`],
      from: props.from,
      to: props.to,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieMotionHumanPosture => {
        const degrees: number = props.degrees(seconds);
        return {
          ...posture,
          joints: { ...posture.joints, [`${side}Toes`]: [degrees, 0, 0] },
          limbs: {
            ...posture.limbs,
            [`${side}Leg`]: humanLegGoal(
              props.body,
              posture,
              side,
              humanRiseFoot(props.body, side, props.stance[side], degrees),
              true,
            ),
          },
        };
      },
    }),
  );
}
