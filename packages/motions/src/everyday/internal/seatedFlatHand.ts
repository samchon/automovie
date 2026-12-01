import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { humanHandShape } from "../../compose/internal/humanHandShape";

/*
 * A seated hand laid flat by a share: the flat shape with its thumb's
 * metacarpal turned by the body's flat-thumb twist
 * (`IAutoMovieMotionHumanBody.flatThumb`), so a palm laid on a thigh or an
 * armrest does not drive its thumb into it.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: For the posture to write the hand into and the ratio, 0 for the
 * posture's own fingers to 1 for the flat hand, the posture with the hand's
 * fingers written.
 */
export function prepareSeatedFlatHand(
  body: Pick<IAutoMovieMotionHumanBody, "flatThumb">,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IAutoMovieMotionHumanPosture {
  // The primitive reads its weight at the moment it is written at: the ratio.
  const flat: IAutoMovieMotionHumanPrimitive = humanHandShape({
    side,
    shape: "flat",
    from: 0,
    to: 1,
    weight: (ratio: number): number => ratio,
  });
  const turn: number = body.flatThumb[side];
  const thumb: AutoMovieHumanoidBone = `${side}ThumbMetacarpal`;
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture => {
    const shown: IAutoMovieMotionHumanPosture = flat.write(posture, ratio);
    if (turn === 0) return shown;
    const angle: readonly [number, number, number] = shown.joints[thumb]!;
    return {
      ...shown,
      joints: {
        ...shown.joints,
        [thumb]: [angle[0], angle[1], angle[2] + turn * ratio],
      },
    };
  };
}
