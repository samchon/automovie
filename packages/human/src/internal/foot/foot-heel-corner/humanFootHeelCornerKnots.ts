import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
} from "@automovie/interface";

import { HUMAN_FOOT_HEEL_CORNER_HALF } from "./HUMAN_FOOT_HEEL_CORNER_HALF";
import { HUMAN_FOOT_HEEL_CORNER_HEIGHT } from "./HUMAN_FOOT_HEEL_CORNER_HEIGHT";

/**
 * The edge's knots from the contact's rear end round the corner.
 *
 * @param frame The foot's frame.
 * @param side -1 for the medial edge, 1 for the lateral.
 */
export function humanFootHeelCornerKnots(
  frame: IAutoMovieHumanFootFrame.IFrame,
  side: -1 | 1,
): AutoMovieVector3Tuple[] {
  const across: number = ACROSS + side * HUMAN_FOOT_HEEL_CORNER_HALF;

  return Array.from(
    { length: CORNER_KNOTS + 1 },
    (_: unknown, i: number): AutoMovieVector3Tuple => {
      const tau: number = (Math.PI / 2) * (i / CORNER_KNOTS);

      return frame.at(
        END - END * Math.sin(tau),
        across,
        (HUMAN_FOOT_HEEL_CORNER_HEIGHT - HUMAN_FOOT_HEEL_CORNER_HEIGHT * Math.cos(tau)) * frame.L,
      );
    },
  );
}

/**
 * The contact's rear end along the foot, foot lengths. Reference median.
 */
const END: number = 0.06;

/**
 * The corner's across place on the midline, foot breadths. Reference median.
 */
const ACROSS: number = 0.455;

/**
 * Knots on the corner's quarter ellipse, intervals. Convention.
 */
const CORNER_KNOTS: number = 6;
