import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { relayPassLaw } from "../partner-exchange/relayPassLaw";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * The outgoing runner of a relay pass, performed over its run: the hand back
 * and open at the stated `at`, the baton worn on it from then. The
 * composition gives the partner, `at` and the baton. It has no timing of its
 * own: the hand is back and open at `at` over the runner's run
 * (`IAutoMovieMotionHumanRun`); a relay race.
 */
export const humanPartnerRelayOutgoing: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["social"]["relayOutgoing"]
> = AutoMovieMotionHumanActionRow.of("relayOutgoing", relayPassLaw, {
  role: "outgoing",
});
