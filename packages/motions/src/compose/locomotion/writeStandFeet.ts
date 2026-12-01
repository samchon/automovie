import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanStandFeet } from "./IHumanStandFeet";
import type { IStandFootPlacement } from "./placeStandFoot";
import { placeStandFoot } from "./placeStandFoot";
import { standingLegs } from "./standingLegs";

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
  return (feet: IHumanStandFeet) => {
    const { left, right } = feet;
    return (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
      carry?: IAutoMovieMotionHumanSupportCarry.ICarry,
    ): IAutoMovieMotionHumanPosture => {
      const near: IStandFootPlacement = placeStandFoot(
        body,
        "left",
        left,
        ratio,
      );
      const far: IStandFootPlacement = placeStandFoot(
        body,
        "right",
        right,
        ratio,
      );
      const { leftLeg, rightLeg }: IAutoMovieMotionHumanPosture["limbs"] =
        standingLegs(body, posture.root, posture.yaw, {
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
            contact: near.contact,
          },
          rightLeg: {
            ...rightLeg!,
            rotation: turned(far.rotation, carry),
            contact: far.contact,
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

/*
 * Prepare the mean displacement of the ankles from where they settle.
 * Returns: The stage of the feet; its reader gives the displacement at a ratio
 * of their settling, world metres.
 */
export function prepareStandFeetOffset(
  body: IAutoMovieMotionHumanBody,
): (feet: IHumanStandFeet) => (ratio: number) => IAutoMovieVector3 {
  return (feet: IHumanStandFeet) => {
    const { left, right, flat } = feet;
    return (ratio: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.subtract(
            placeStandFoot(body, "left", left, ratio).ankle,
            flat.left,
          ),
          AutoMovieEngineVector3.subtract(
            placeStandFoot(body, "right", right, ratio).ankle,
            flat.right,
          ),
        ),
        0.5,
      );
  };
}
