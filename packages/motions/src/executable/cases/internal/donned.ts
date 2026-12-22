import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { handledBeat } from "../../../internal/work/handledBeat";
import { workPlay } from "../../../internal/work/workPlay";

/**
 * Put on what a hand holds, so that the act after it starts with the item worn.
 *
 * @param prop The held item, whose site `wear` lies on the body.
 * @param hand The hand that holds it.
 * @param on What wears it.
 * @param seat Where its `wear` site ends; against the skin when absent.
 */
export function donned(
  prop: string,
  hand: AutoMovieHumanSide,
  on: Extract<IAutoMovieMotionHumanCustody.IDestination, { type: "wear" }>["on"],
  seat?: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionHumanPlay {
  return workPlay({
    name: "donned",
    beats: [handledBeat({
      name: "item", prop, hand, start: { type: "held" }, stops: [],
      place: {
        target: { type: "wear", on, ...(seat === undefined ? {} : { seat }) }, via: "wear", seconds: 1, setback: 0.04, withdraw: 0.7,
      },
    }, "start", "end")],
  });
}
