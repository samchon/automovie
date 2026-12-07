import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareHumanBendSide } from "../bend-strain/prepareHumanBendSide";
import type { IHumanBendChain } from "./IHumanBendChain";
import type { IHumanBendFixed as IFixed } from "./IHumanBendFixed";
import type { IHumanBendMoment as IMoment } from "./IHumanBendMoment";
import type {
  IHumanBendSearchCandidate,
} from "./IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "./IHumanBendSearchScore";
import {
  prepareSearchHumanBendSearch,
} from "./prepareSearchHumanBendSearch";

/**
 * Read strain for the elbow nearest the supplied bend hint.
 *
 * Return `Infinity` for an unreachable wrist or a rejected elbow.
 */
export function prepareHumanBendHintStrain(
  props: Omit<IFixed, "fallback">,
): (moment: IMoment, bend: IAutoMovieVector3) => number {
  const search: ReturnType<typeof prepareSearchHumanBendSearch> =
    prepareSearchHumanBendSearch(props.body, props.side);
  return (moment: IMoment, bend: IAutoMovieVector3): number => {
    const found: IHumanBendSearchCandidate | string = search(moment)(
      moment,
      (
        chain: IHumanBendChain,
      ): ((candidate: IHumanBendSearchCandidate) => IHumanBendSearchScore) =>
        prepareHumanBendSide(chain.shoulder, moment.point, bend),
    );
    return typeof found === "string" || found.overshoot !== 0
      ? Infinity
      : found.strain;
  };
}
