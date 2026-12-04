import type { IAutoMovieHumanHeadNose, IAutoMovieHumanHeadNoseFrame } from "@automovie/interface";
import { AutoMovieHumanHeadNoseAla } from "../../../generation/AutoMovieHumanHeadNoseAla";
import { AutoMovieHumanHeadNoseBase } from "../../../generation/AutoMovieHumanHeadNoseBase";
import { AutoMovieHumanHeadNoseBridge } from "../../../generation/AutoMovieHumanHeadNoseBridge";
import { AutoMovieHumanHeadNoseFrame } from "../../../generation/AutoMovieHumanHeadNoseFrame";
import { AutoMovieHumanHeadNoseTip } from "../../../generation/AutoMovieHumanHeadNoseTip";

import { NOSE } from "./NOSE";

export function prepareHeight(
  input: IAutoMovieHumanHeadNose.IInput,
): (y: number, a: number) => number {
  const ridgeAt = AutoMovieHumanHeadNoseBridge.prepareRidge(
    input.compiled,
    input.face.profileKnots,
  );
  const p: number = input.face.underside[1]!;
  return (y: number, a: number): number => {
    const frame: IAutoMovieHumanHeadNoseFrame.IFrame =
      AutoMovieHumanHeadNoseFrame.at(input.plan, input.face, y);
    const ridge: number = ridgeAt(frame, a);
    const ball: number = AutoMovieHumanHeadNoseTip.ball(
      frame,
      input.face.tipBall,
      a,
    );
    const ala: number = AutoMovieHumanHeadNoseAla.lobes(
      frame,
      input.face.ala,
      y,
      a,
    );
    const body: number = Math.hypot(
      (ridge ** NOSE + ball ** NOSE) ** (1 / NOSE),
      ala,
    );
    const floor: number = AutoMovieHumanHeadNoseBase.floor(
      input.plan,
      input.face,
      y,
      a,
    );
    return body > 0 && floor > 0 ? (body ** -p + floor ** -p) ** (-1 / p) : 0;
  };
}
