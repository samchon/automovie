import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanLexiconParams,
} from "@automovie/interface";
import { handToFace } from "../../daily/internal/handToFace";
import { AutoMovieMotionHumanActionRow } from "../../law/AutoMovieMotionHumanActionRow";

/*
 * A sip taken after a toast. Takes the sip as the `sip` drink row does: held
 * 0.5 s at the mouth (`handToFaceRows.ROWS`, provisional).
 */
export const humanSocialToastSip: IAutoMovieMotionHumanActionLaw<
  IAutoMovieMotionHumanLexiconParams["social"]["toastSip"]
> = AutoMovieMotionHumanActionRow.of("toastSip", handToFace, {
  kind: "sip",
});
