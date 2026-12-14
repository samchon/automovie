import { AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieHumanHeadNose,
  IAutoMovieHumanHeadNoseFrame,
} from "@automovie/interface";

import { humanHeadNoseAlaLobes } from "../head-nose-ala/humanHeadNoseAlaLobes";
import { humanHeadNoseBaseFloor } from "../head-nose-base/humanHeadNoseBaseFloor";
import { humanHeadNoseBridgePrepareRidge } from "../head-nose-bridge/humanHeadNoseBridgePrepareRidge";
import { humanHeadNoseFrameAt } from "../head-nose-frame/humanHeadNoseFrameAt";
import { humanHeadNoseTipBall } from "../head-nose-tip/humanHeadNoseTipBall";
import { HUMAN_HEAD_NOSE_NOSE } from "./HUMAN_HEAD_NOSE_NOSE";

/**
 * Height of the nose at a point of the base surface.
 *
 * @param input What the nose reads.
 * @returns Relief in millimetres by point height and distance from the
 * midline.
 */
export function humanHeadNosePrepareHeight(
  input: IAutoMovieHumanHeadNose.IInput,
): (y: number, a: number) => number {
  const ridgeAt = humanHeadNoseBridgePrepareRidge(
    input.compiled,
    input.face.profileKnots,
  );
  const p: number = input.face.underside[1]!;
  return (y: number, a: number): number => {
    const frame: IAutoMovieHumanHeadNoseFrame.IFrame =
      humanHeadNoseFrameAt(input.plan, input.face, y);
    const ridge: number = ridgeAt(frame, a);
    const ball: number = humanHeadNoseTipBall(frame, input.face.tipBall, a);
    const ala: number = humanHeadNoseAlaLobes(frame, input.face.ala, y, a);
    const body: number = Math.hypot(
      AutoMovieCoreMath.pow(
        AutoMovieCoreMath.pow(ridge, HUMAN_HEAD_NOSE_NOSE) + AutoMovieCoreMath.pow(ball, HUMAN_HEAD_NOSE_NOSE),
        1 / HUMAN_HEAD_NOSE_NOSE,
      ),
      ala,
    );
    const floor: number = humanHeadNoseBaseFloor(input.plan, input.face, y, a);
    return body > 0 && floor > 0
      ? AutoMovieCoreMath.pow(
          AutoMovieCoreMath.pow(body, -p) + AutoMovieCoreMath.pow(floor, -p),
          -1 / p,
        )
      : 0;
  };
}
