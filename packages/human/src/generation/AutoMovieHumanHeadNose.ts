import type {
  IAutoMovieHumanHeadNose,
  IAutoMovieHumanHeadNoseFrame,
} from "@automovie/interface";

import { AutoMovieHumanHeadNoseAla } from "./AutoMovieHumanHeadNoseAla";
import { AutoMovieHumanHeadNoseBase } from "./AutoMovieHumanHeadNoseBase";
import { AutoMovieHumanHeadNoseBridge } from "./AutoMovieHumanHeadNoseBridge";
import { AutoMovieHumanHeadNoseFrame } from "./AutoMovieHumanHeadNoseFrame";
import { AutoMovieHumanHeadNoseTip } from "./AutoMovieHumanHeadNoseTip";

/**
 * The nose assembled from its pieces: a column of the dorsum's ridge and the
 * tip's lobule, which share an axis, joined to the alar lobules by a quadratic
 * union, and trimmed from below by the base it stands on, by a harmonic union.
 * A sharper union of lobes that stand apart ruled a valley of 0.75 mm radius
 * between the tip and the wing, under the sections' 1.6 mm controls, and the
 * cells aliased it into teeth at whatever pitch they had.
 *
 * Reads the pieces' own inputs (the nose's frame, the prior's face constants,
 * the compiled splines and the skeleton). Publishes the nose's height over the
 * base surface in millimetres, zero off the nose.
 */
export namespace AutoMovieHumanHeadNose {
  /**
   * Height of the nose at a point of the base surface.
   *
   * @param input What the nose reads.
   * @returns Relief in millimetres by point height and distance from the
   * midline.
   */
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

  /** Sharpness of the soft maximum along the nose's own axis: the dorsum and the tip meet by a power mean of this order. */
  export const NOSE: number = 5;
}
