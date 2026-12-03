import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Minimize wrist travel on the layered graph of digit assignments.
 *
 * Adapted from the existing manipulate planner (AutoMovie e18bc0389,
 * authoring/internal/fingerSites.ts). Handrix §5.2 motivates the wrist-motion
 * cost (ElKoura and Singh, SCA 2003, pp. 110–119).
 */
export function fingerSites(
  presses: readonly IFreePress[],
  free: readonly IAutoMovieMotionHumanHand.DigitSurface[],
  wrist: (press: IAutoMovieMotionHumanHand.ISitePress) => IAutoMovieVector3,
): readonly IAutoMovieMotionHumanHand.DigitSurface[] {
  let suffix: readonly IStep[] = [];
  for (let i: number = presses.length - 1; i >= 0; --i) {
    const press: IFreePress = presses[i]!;
    const digits: readonly IAutoMovieMotionHumanHand.DigitSurface[] =
      press.digit === undefined ? free : [press.digit];
    suffix = digits.map((digit: IAutoMovieMotionHumanHand.DigitSurface): IStep => {
      const place: IAutoMovieVector3 = wrist({ ...press, digit });
      let cost: number = Infinity;
      let next: IStep | undefined;
      for (const candidate of suffix) {
        const travel: number =
          AutoMovieEngineVector3.distance(place, candidate.place) + candidate.cost;
        // The layer is in finger order, so equal costs keep the earlier suffix.
        if (next === undefined || travel < cost) {
          cost = travel;
          next = candidate;
        }
      }
      return { digit, place, cost: next === undefined ? 0 : cost, next };
    });
  }
  const first: IStep | undefined = suffix.reduce<IStep | undefined>(
    (best, step) => best === undefined || step.cost < best.cost ? step : best,
    undefined,
  );
  const digits: IAutoMovieMotionHumanHand.DigitSurface[] = [];
  for (let step: IStep | undefined = first; step !== undefined; step = step.next)
    digits.push(step.digit);
  return digits;
}

/** A press whose digit may be free. */
interface IFreePress extends IAutoMovieMotionHumanHand.IPressSite {
  digit?: IAutoMovieMotionHumanHand.DigitSurface;
}

/** A digit's wrist place and its cheapest remaining path. */
interface IStep {
  digit: IAutoMovieMotionHumanHand.DigitSurface;
  place: IAutoMovieVector3;
  cost: number;
  next: IStep | undefined;
}
