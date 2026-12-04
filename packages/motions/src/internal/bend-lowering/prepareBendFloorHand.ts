import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { humanHandShape } from "../hand-kinematics/humanHandShape";
import { prepareBendFloorThumb } from "../../everyday/internal/prepareBendFloorThumb";

/*
 * Open the working hand against its palmar plane as it arrives at the floor:
 * the flat shape with its thumb's metacarpal turned by the twist that clears
 * the palm (`bendFloorThumb`), both written by the same weight.
 * Parameter body: The body.
 * Parameter shape: The posture whose root and heading the thumb is read in.
 * Parameter side: The hand.
 * Parameter end: The film second the hand is flat by.
 * Parameter weight: The share of the flat hand at a film second, 0 to 1.
 * Returns: The hand's writer.
 */
export function prepareBendFloorHand(
  body: IAutoMovieMotionHumanBody,
  shape: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  end: number,
  weight: (t: number) => number,
): IAutoMovieMotionHumanPrimitive {
  const flat: IAutoMovieMotionHumanPrimitive = humanHandShape({
    side,
    shape: "flat",
    start: 0,
    end: end,
    weight,
  });
  const turn: number = prepareBendFloorThumb(body, side)(shape);
  if (turn === 0) return flat;
  const thumb: AutoMovieHumanoidBone = `${side}ThumbMetacarpal`;
  return {
    ...flat,
    write: (posture, t, previous, projection) => {
      const shown = flat.write(posture, t, previous, projection);
      const angle = shown.joints[thumb]!;
      return {
        ...shown,
        joints: {
          ...shown.joints,
          [thumb]: [angle[0], angle[1], angle[2] + turn * weight(t)],
        },
      };
    },
  };
}
