import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootColumnLaw,
  IAutoMovieHumanFootFrame,
} from "@automovie/interface";
import { Singleton } from "tstl";

import { humanFootColumnLawPlan } from "../foot-column-law/humanFootColumnLawPlan";
import { HUMAN_FOOT_HEEL_CORNER_HALF } from "../foot-heel-corner/HUMAN_FOOT_HEEL_CORNER_HALF";

/**
 * One edge's knots up the tendon.
 *
 * @param frame The foot's frame.
 * @param side -1 for the medial edge, 1 for the lateral.
 */
export function humanFootAchillesKnots(
  frame: IAutoMovieHumanFootFrame.IFrame,
  side: -1 | 1,
): AutoMovieVector3Tuple[] {
  const law: IAutoMovieHumanFootColumnLaw.IPlan = LAW.get();

  return KNOTS.map(
    (q: readonly [number, number, number]): AutoMovieVector3Tuple =>
      frame.at(
        law.along(q[2]),
        law.across(q[2]) + side * HUMAN_FOOT_HEEL_CORNER_HALF,
        q[2] * frame.H,
      ),
  );
}

/**
 * The tendon's plan law over its knots' heights (`AutoMovieHumanFootColumnLaw`):
 * the guide reads each knot at its own height on it.
 */
const LAW: Singleton<IAutoMovieHumanFootColumnLaw.IPlan> = new Singleton(
  (): IAutoMovieHumanFootColumnLaw.IPlan =>
    humanFootColumnLawPlan(
      KNOTS.map((q: readonly [number, number, number]): number => q[2]),
      KNOTS.map((q: readonly [number, number, number]): number => q[0]),
      KNOTS.map((q: readonly [number, number, number]): number => q[1]),
    ),
);

/**
 * The tendon's knots along the midline, lowest first: `[a, u, eta]`. Reference median.
 */
const KNOTS: readonly (readonly [number, number, number])[] = [
  [0.0075, 0.44, 0.5],
  [0.024, 0.42, 0.7],
  [0.0405, 0.41, 1],
  [0.046, 0.4, 1.2],
  [0.04475, 0.393, 1.4621],
];
