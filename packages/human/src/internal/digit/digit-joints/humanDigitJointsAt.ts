import type {
  AutoMovieHumanSex,
  IAutoMovieHandAnthropometry,
} from "@automovie/interface";

import {
  AutoMovieHumanHandAnthropometry,
} from "../../../anthropometry/AutoMovieHumanHandAnthropometry";

/**
 * A digit's joint, scaled to the person's hand.
 *
 * @param sex The person's sex.
 * @param handLength The person's hand length, mm.
 * @param digit 1 (thumb) to 5 (little).
 * @param joint 1, the joint nearest the tip, or 2, the next.
 * @returns The joint's breadth and girth, mm.
 */
export function humanDigitJointsAt(
  sex: AutoMovieHumanSex,
  handLength: number,
  digit: 1 | 2 | 3 | 4 | 5,
  joint: 1 | 2,
): IAutoMovieHandAnthropometry.IJoint {
  const k: 0 | 1 = sex === "female" ? 0 : 1;
  const scale: number =
    handLength / AutoMovieHumanHandAnthropometry.HAND_LENGTH[k];
  const read: IAutoMovieHandAnthropometry.IJoint =
    AutoMovieHumanHandAnthropometry.JOINTS[k][digit - 1]![joint - 1]!;
  return { breadth: scale * read.breadth, girth: scale * read.girth };
}
