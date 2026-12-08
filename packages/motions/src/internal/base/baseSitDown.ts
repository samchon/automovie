import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { expectHumanBase } from "../entry-support/expectHumanBase";

/**
 * Sit down from standing onto a seat.
 */
export function baseSitDown<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISitDown<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  expectHumanBase(context, "standing");
  const { commit, contact } = props.times;
  const timing: IAutoMovieMotionHumanBase.ISeatClock = {
    ...(commit === undefined ? {} : { commit: props.phases.time(commit) }),
    ...(contact === undefined ? {} : { contact: props.phases.time(contact) }),
    seated: props.phases.time(props.times.seated),
    end: props.phases.end,
  };
  return AutoMovieMotionHumanBase.prepareSeating(
    context,
    {
      seat: props.seat,
      ...(props.back === undefined ? {} : { back: props.back }),
      ...(props.legs === undefined ? {} : { legs: props.legs }),
    },
    timing,
  ).part;
}
