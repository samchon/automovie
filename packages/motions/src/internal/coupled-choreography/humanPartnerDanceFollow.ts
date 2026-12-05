import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { approach } from "../motion-vocabulary/choreography/approach";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/**
 * The follower of a walking partner dance: at the leader's right, 0.4 m off
 * (provisional, a promenade's side-by-side hold), walking at the leader's
 * speed (the slow walk, IAutoMovieMotionHumanWalkParams.pace) by the
 * speed-matching law of a follower (`approach`'s `track: "pace"`). The
 * composition gives the leader as the target.
 */
export const humanPartnerDanceFollow: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["social"]["danceFollow"]
> = AutoMovieMotionHumanActionRow.of("danceFollow", approach, {
  from: "right",
  at: 0.4,
  pace: "slow",
  track: "pace",
});
