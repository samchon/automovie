import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { clinch } from "../../grappling/internal/clinch";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";
import { HUMAN_GRAPPLE_JUDO_GRIP } from "../staged-motion/footwork/presets/HUMAN_GRAPPLE_JUDO_GRIP";

/*
 * Judo's grip (kumikata) for a throw: the right hand on the partner's left
 * collar and the left on the right sleeve, held two seconds (provisional).
 * The composition gives the partner.
 */
export const humanPartnerJudoGrip: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["social"]["judoGrip"]
> = AutoMovieMotionHumanActionRow.of(
  "judoGrip",
  clinch,
  HUMAN_GRAPPLE_JUDO_GRIP,
);
