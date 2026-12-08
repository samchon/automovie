import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { FIRST_JOINTS } from "./FIRST_JOINTS";
import type { IStraightDigit } from "./IStraightDigit";
import type { ISurfaceJoint } from "./ISurfaceJoint";

/**
 * The digit surfaces the rig can reach with, straight in a kept hand rotation:
 * each one's length from its first joint, its unit direction and its place
 * from the wrist; a digit the rig lacks is left out.
 */
export function straightDigits(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  rotation: IAutoMovieQuaternion,
): IStraightDigit[] {
  const hand: AutoMovieHumanoidBone = side === "left"
    ? "leftHand"
    : "rightHand";
  const wrist: IAutoMovieVector3 | undefined =
    body.rest[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftHand
        : AutoMovieEngineBoneIndex.rightHand
    ];
  if (wrist === undefined || !body.topology.reachableBones.includes(hand))
    return [];
  return FIRST_JOINTS.flatMap(
    ({ digit, left, right }: ISurfaceJoint): IStraightDigit[] => {
      const joint: AutoMovieHumanoidBone = side === "left" ? left : right;
      const knuckle: IAutoMovieVector3 | undefined =
        body.rest[AutoMovieEngineBoneIndex[joint]];
      if (
        knuckle === undefined ||
        !body.topology.reachableBones.includes(joint)
      )
        return [];
      const offset: IAutoMovieVector3 = humanHandPrepareOffset(
        body,
        side,
        digit,
        "flat",
      )().point;
      const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        offset,
        AutoMovieEngineVector3.subtract(knuckle, wrist),
      );
      return [
        {
          digit,
          length: AutoMovieEngineVector3.length(span),
          along: AutoMovieEngineVector3.normalize(
            AutoMovieEngineQuaternion.rotateVector(rotation, span),
          ),
          surface: AutoMovieEngineQuaternion.rotateVector(rotation, offset),
        },
      ];
    },
  );
}
