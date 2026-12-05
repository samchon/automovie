import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { walk } from "../../internal/locomotion/walk";

/**
 * The leader of a walking partner dance: the slow walk, about 0.82 m/s at the
 * reference hip (IAutoMovieMotionHumanWalkParams.pace), the follower
 * keeps pace with; a waltz-like promenade, a stately procession. The
 * composition gives where to.
 */
export const humanPartnerDanceLead: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["social"]["danceLead"]
> = AutoMovieMotionHumanActionRow.of("danceLead", walk, {
  pace: "slow",
});
