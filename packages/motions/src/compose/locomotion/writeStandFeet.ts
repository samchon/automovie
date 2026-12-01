import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanStandFeet } from "./IHumanStandFeet";
import type { IStandFootPlacement } from "./placeStandFoot";
import { placeStandFoot } from "./placeStandFoot";
import { standingLegs } from "./standingLegs";

/*
 * A posture with the stance's feet and toes at a share of their settling,
 * carried by the support they stand on.
 */
export function writeStandFeet(
  body: IAutoMovieMotionHumanBody,
  feet: IHumanStandFeet,
  posture: IAutoMovieMotionHumanPosture,
  share: number,
  carry?: IAutoMovieMotionHumanSupportCarry.ICarry,
): IAutoMovieMotionHumanPosture {
  const placed: Record<AutoMovieHumanSide, IStandFootPlacement> = {
    left: placeStandFoot(body, "left", feet.left, share),
    right: placeStandFoot(body, "right", feet.right, share),
  };
  const legs: IAutoMovieMotionHumanPosture["limbs"] = standingLegs(
    body,
    posture.root,
    posture.yaw,
    {
      left: carry?.point(placed.left.ankle) ?? placed.left.ankle,
      right: carry?.point(placed.right.ankle) ?? placed.right.ankle,
    },
  );
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
  const joints: IAutoMovieMotionHumanPosture["joints"] = { ...posture.joints };
  for (const side of ["left", "right"] as const) {
    const foot: IStandFootPlacement = placed[side];
    limbs[`${side}Leg`] = {
      ...legs[`${side}Leg`]!,
      rotation:
        carry === undefined
          ? foot.rotation
          : AutoMovieEngineQuaternion.multiply(carry.turn, foot.rotation),
      contact: foot.contact,
    };
    joints[`${side}Toes`] = [foot.toes, 0, 0];
  }
  return { ...posture, joints, limbs };
}

/*
 * The mean displacement of the ankles from where they settle, at a share of
 * their settling, world metres.
 */
export function standFeetOffset(
  body: IAutoMovieMotionHumanBody,
  feet: IHumanStandFeet,
  share: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.subtract(
        placeStandFoot(body, "left", feet.left, share).ankle,
        feet.flat.left,
      ),
      AutoMovieEngineVector3.subtract(
        placeStandFoot(body, "right", feet.right, share).ankle,
        feet.flat.right,
      ),
    ),
    0.5,
  );
}
