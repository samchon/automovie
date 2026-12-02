import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanHand } from "../AutoMovieMotionHumanHand";

/*
 * The digits of one hand's presses: each press's own digit, or the Viterbi
 * path over the five fingertips of least total movement. A stroke costs the
 * longer of the wrist's travel and the fingertips' lift and descent. Distinct
 * digits release and descend together; a reused one travels through its hover
 * plane between both key bottoms. This keeps one placement of the hand over a
 * run of nearby keys, as ElKoura and Singh (2003, Handrix, SCA, pp. 110-119)
 * report of a fretting hand.
 */
export function fingerSites(
  body: IAutoMovieMotionHumanBody,
  presses: readonly IFreePress[],
  aim: IAutoMovieMotionHumanHand.IPressWrist,
): readonly IAutoMovieMotionHumanHand.DigitSurface[] {
  const hover: number = aim.hover;
  const wrist: ReturnType<typeof AutoMovieMotionHumanHand.preparePressWrist> =
    AutoMovieMotionHumanHand.preparePressWrist(body, aim);
  const last: readonly IStep[] = presses.reduce(
    (steps: readonly IStep[], press: IFreePress, i: number): readonly IStep[] =>
      (press.digit === undefined ? TIPS : [press.digit]).map(
        (digit: IAutoMovieMotionHumanHand.DigitSurface): IStep => {
          const place: IAutoMovieVector3 = wrist({ ...press, digit });
          return i === 0
            ? { digit, place, cost: 0, before: null }
            : cheapest(
                steps.map(
                  (before: IStep): IStep => ({
                    digit,
                    place,
                    before,
                    cost:
                      before.cost +
                      stroke(before, presses[i - 1]!, digit, press, place, hover),
                  }),
                ),
              );
        },
      ),
    [],
  );
  return path(cheapest(last));
}

/* The movement of one stroke, metres. */
function stroke(
  before: IStep,
  released: IFreePress,
  digit: IAutoMovieMotionHumanHand.DigitSurface,
  pressed: IFreePress,
  place: IAutoMovieVector3,
  hover: number,
): number {
  const lift: number = released.travel + hover;
  const drop: number = pressed.travel + hover;
  const tips: number =
    before.digit === digit
      ? Math.hypot(
          AutoMovieEngineVector3.distance(pressed.point, released.point),
          lift + drop,
        )
      : Math.max(lift, drop);
  return Math.max(AutoMovieEngineVector3.distance(place, before.place), tips);
}

/* The step of least cost, the earliest of equals. */
function cheapest(steps: readonly IStep[]): IStep {
  return steps.reduce(
    (best: IStep, step: IStep): IStep => (step.cost < best.cost ? step : best),
  );
}

/* The digits along the links back to the first press. */
function path(
  step: IStep,
): readonly IAutoMovieMotionHumanHand.DigitSurface[] {
  const digits: IAutoMovieMotionHumanHand.DigitSurface[] = [];
  for (let at: IStep | null = step; at !== null; at = at.before)
    digits.push(at.digit);
  return digits.reverse();
}

/* A press whose digit may be free. */
interface IFreePress extends IAutoMovieMotionHumanHand.IPressSite {
  digit?: IAutoMovieMotionHumanHand.DigitSurface;
}

/* A press by one digit, the wrist there and the cheapest way to it. */
interface IStep {
  digit: IAutoMovieMotionHumanHand.DigitSurface;
  place: IAutoMovieVector3;
  cost: number;
  before: IStep | null;
}

/* The digits a free press chooses from, the smaller finger first. */
const TIPS: readonly IAutoMovieMotionHumanHand.DigitSurface[] = [
  "thumbTip",
  "indexTip",
  "middleTip",
  "ringTip",
  "littleTip",
];
