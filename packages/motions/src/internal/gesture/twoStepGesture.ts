import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReachTiming,
} from "@automovie/interface";

import type { IHandPhrase } from "./IHandPhrase";
import { besides } from "./besides";
import { gesturePlay } from "./gesturePlay";
import type { handGesture } from "./handGesture";
import { ledPhrase } from "./ledPhrase";

/**
 * Perform a gesture that comes to one place and goes on to another: the hands
 * arrive at `open` and end the movement at `stroke`.
 *
 * @param name The play's name.
 * @param props The times and what the rest of the body does.
 * @param from What each hand does at `open`.
 * @param to What each hand does at `stroke`.
 * @param more Operations on the same instants; none when absent.
 * @returns The play.
 */
export function twoStepGesture(
  name: string,
  props: twoStepGesture.ITwoStep,
  from: readonly IHandPhrase.IHand[],
  to: readonly IHandPhrase.IHand[],
  more: readonly IAutoMovieMotionHumanOperand<string>[] = [],
): IAutoMovieMotionHumanPlay {
  const { approach, rest, move, hold, retract, manner, body } = props;
  return gesturePlay(name, ledPhrase({
    beats: [
      {
        name: "open",
        hands: from,
        ...(approach === undefined ? {} : { approach }),
        ...(rest === undefined ? {} : { hold: rest }),
      },
      { name: "stroke", hands: to, approach: move, ...(hold === undefined ? {} : { hold }) },
    ],
    ...(retract === undefined ? {} : { retract }),
    ...(manner === undefined ? {} : { manner }),
  }, (props.leads ?? []).map((lead) => ({ ...lead, from: "open", to: "stroke" }))), "stroke", [
    ...besides({ ...body, reached: "stroke", leave: hold === undefined ? "stroke" : "strokeLeave" }),
    ...more,
  ]);
}

/** Companion types of {@link twoStepGesture}. */
export namespace twoStepGesture {
  /** The times of a gesture with a place to come from. */
  export interface ITwoStep extends handGesture.IGesture {
    /**
     * Seconds the hands rest at the first place, to `openLeave`; none when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly rest?: number;

    /** Seconds or steady pace from the first place, `open`, to the last, `stroke`. */
    readonly move: IAutoMovieMotionHumanReachTiming;

    /** The place of a soft thing that a hand holds from `open` until it leaves `stroke`; no hand holds one when absent. */
    readonly leads?: readonly (ledPhrase.ISoftHold & { readonly side: AutoMovieHumanSide })[];
  }
}
