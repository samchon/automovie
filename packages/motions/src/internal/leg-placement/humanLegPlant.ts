import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { placeHumanLeg } from "../limb-chain-placement/placeHumanLeg";

/**
 * A foot kept planted on one placement between two instants.
 * Parameter body: The body.
 * Parameter clock: The action's clock.
 * Parameter side: The leg.
 * Parameter window: The instants the plant starts and ends at.
 * Parameter at: Where the foot stands.
 * Returns: The primitive.
 */
export function humanLegPlant(
  body: IAutoMovieMotionHumanBody,
  clock: IAutoMovieMotionClock,
  side: AutoMovieHumanSide,
  window: readonly [string, string],
  at: IAutoMovieMotionHumanFoot.IPlacement,
): IAutoMovieMotionHumanPrimitive {
  const primitive: IAutoMovieMotionHumanPrimitive = placeHumanLeg({
    body,
    side,
    start: clock.time(window[0]),
    end: clock.time(window[1]),
    placement: (): IAutoMovieMotionHumanFoot.IPlacement => at,
    planted: (): boolean => true,
  });
  return { ...primitive, reads: ["root", `${side}Leg`] };
}
