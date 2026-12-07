import type {
  IAutoMovieMotionHumanBallPlayContact,
  IAutoMovieMotionHumanPropFlight,
} from "@automovie/interface";

/**
 * A flight or leg contact as a play event.
 */
export function contact(
  t: number,
  met: IAutoMovieMotionHumanPropFlight.IContact,
): IAutoMovieMotionHumanBallPlayContact {
  return {
    kind: "contact",
    time: t,
    struck: met.struck,
    point: met.point,
    outcome: met.outcome,
  };
}
