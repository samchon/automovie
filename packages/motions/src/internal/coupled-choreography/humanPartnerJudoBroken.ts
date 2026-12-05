import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { kuzushi as autoMovieMotionHumanGrappleKuzushi } from "../grappling/auto-movie-motion-human-grapple/kuzushi";

/**
 * The receiver of a judo throw drawn off balance forward (`kuzushi`), the
 * body tipped about the ankles over the toes and held a second.
 */
export function humanPartnerJudoBroken(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconParams["social"]["judoBroken"]
  >,
): IAutoMovieMotionHumanPrepared {
  return {
    ...autoMovieMotionHumanGrappleKuzushi(context),
    family: "kuzushi",
  };
}
