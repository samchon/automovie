import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import { AutoMovieMotionHumanGrapple } from "../../grappling/AutoMovieMotionHumanGrapple";

/*
 * The receiver of a judo throw drawn off balance forward (`kuzushi`), the
 * body tipped about the ankles over the toes and held a second.
 */
export function humanPartnerJudoBroken(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanLexiconParams["social"]["judoBroken"]
  >,
): IAutoMovieMotionHumanPrepared {
  return {
    ...AutoMovieMotionHumanGrapple.kuzushi(context),
    family: "kuzushi",
  };
}
