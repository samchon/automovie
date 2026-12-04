import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IHumanStandFeet } from "./IHumanStandFeet";
import { type IStandFootPlacement } from "./IStandFootPlacement";
import { preparePlaceStandFoot } from "./preparePlaceStandFoot";
import { prepareStandingLegs } from "../../compose/locomotion/prepareStandingLegs";

/*
 * Prepare a stance's feet on a body.
 * Returns: The stage of the feet; its reader gives a posture with the stance's
 * feet and toes at a ratio of their settling, carried by the support they stand
 * on.
 */
export function prepareWriteStandFeet(
  body: IAutoMovieMotionHumanBody,
): (
  feet: IHumanStandFeet,
) => (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
  carry?: IAutoMovieMotionHumanSupportCarry.ICarry,
) => IAutoMovieMotionHumanPosture {
  const placeLeft: ReturnType<typeof preparePlaceStandFoot> =
    preparePlaceStandFoot(body, "left");
  const placeRight: ReturnType<typeof preparePlaceStandFoot> =
    preparePlaceStandFoot(body, "right");
  const legsAt: ReturnType<typeof prepareStandingLegs> =
    prepareStandingLegs(body);
  return (feet: IHumanStandFeet) => {
    const { left, right } = feet;
    const nearAt: ReturnType<typeof placeLeft> = placeLeft(left);
    const farAt: ReturnType<typeof placeRight> = placeRight(right);
    return (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
      carry?: IAutoMovieMotionHumanSupportCarry.ICarry,
    ): IAutoMovieMotionHumanPosture => {
      const near: IStandFootPlacement = nearAt(ratio);
      const far: IStandFootPlacement = farAt(ratio);
      const { leftLeg, rightLeg }: IAutoMovieMotionHumanPosture["limbs"] =
        legsAt(posture.yaw)(posture.root, {
          left: carry?.point(near.ankle) ?? near.ankle,
          right: carry?.point(far.ankle) ?? far.ankle,
        });
      return {
        ...posture,
        joints: {
          ...posture.joints,
          leftToes: [near.toes, 0, 0],
          rightToes: [far.toes, 0, 0],
        },
        limbs: {
          ...posture.limbs,
          leftLeg: {
            ...leftLeg!,
            rotation: turned(near.rotation, carry),
            contact: { ...near.contact },
          },
          rightLeg: {
            ...rightLeg!,
            rotation: turned(far.rotation, carry),
            contact: { ...far.contact },
          },
        },
      };
    };
  };
}

/*
 * A foot's rotation, turned with the support that carries it.
 */
function turned(
  rotation: IAutoMovieQuaternion,
  carry: IAutoMovieMotionHumanSupportCarry.ICarry | undefined,
): IAutoMovieQuaternion {
  return carry === undefined
    ? rotation
    : AutoMovieEngineQuaternion.multiply(carry.turn, rotation);
}
