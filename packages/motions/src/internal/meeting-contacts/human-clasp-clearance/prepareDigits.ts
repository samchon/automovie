import type {
  AutoMovieHumanSide,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { HUMAN_GRIP_CLOSING } from "../../grasp/HUMAN_GRIP_CLOSING";
import { prepareHumanGripChain } from "../../grasp/prepareHumanGripChain";
import type { IPhalanx as IHumanClaspClearancePhalanx } from "./IPhalanx";
import { preparePlacedDigits } from "./preparePlacedDigits";

/**
 * Prepare a body's digit capsules for its candidate poses.
 *
 * @param body The body, unchanged through the search.
 * @param side The hand.
 * @returns A reader of a candidate's displayed bones that places its fifteen
 *   phalanx segments, world metres, in power-grip closing order.
 */
export function prepareDigits(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => readonly IHumanClaspClearancePhalanx[] {
  const chainOf: ReturnType<typeof prepareHumanGripChain> =
    prepareHumanGripChain(body, side);
  return preparePlacedDigits(
    HUMAN_GRIP_CLOSING.power.map(
      (
        digit: IAutoMovieMotionHumanGrip.Digit,
      ): IAutoMovieCurlChainUntilContact.IChain => chainOf(digit),
    ),
  );
}
