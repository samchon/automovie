import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { relayPassLaw } from "../partner-exchange/relayPassLaw";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * Things two people do as partners in sport and dance, each a row of a law
 * whose roles share a stated instant or a meeting. Register the rows a film
 * uses.
 */
/**
 * The incoming runner of a relay pass, performed over its run: the baton worn
 * in the hand pushed into the outgoing hand at the stated `at`. The
 * composition gives the partner, `at` and the baton. It has no timing of its
 * own: the pass happens at `at` over the runner's run (a jog, run or sprint
 * of `IAutoMovieMotionHumanRun`, 2.3 to 6.8 m/s at the reference hip); a
 * relay race.
 */
export const humanPartnerRelayIncoming: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["social"]["relayIncoming"]
> = AutoMovieMotionHumanActionRow.of("relayIncoming", relayPassLaw, {
  role: "incoming",
});
