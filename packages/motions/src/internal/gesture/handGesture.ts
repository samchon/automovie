import type {
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReachTiming,
  IAutoMovieMotionHumanTemplateParams,
} from "@automovie/interface";

import type { IHandPhrase } from "./IHandPhrase";
import { besides } from "./besides";
import { gesturePlay } from "./gesturePlay";
import { handPhrase } from "./handPhrase";

/**
 * Perform a gesture of one beat: the hands arrive at `stroke`, repeat to
 * `strokeEnd` when asked, stay to `strokeLeave` and return.
 *
 * @param name The play's name.
 * @param props The times and what the rest of the body does.
 * @param hands What each hand does.
 * @param repeat The strokes of the beat; none when absent.
 * @param more Operations on the same instants; none when absent.
 * @returns The play.
 */
export function handGesture(
  name: string,
  props: handGesture.IGesture,
  hands: readonly IHandPhrase.IHand[],
  repeat?: IHandPhrase.IRepeat,
  more: readonly IAutoMovieMotionHumanOperand<string>[] = [],
): IAutoMovieMotionHumanPlay {
  const { approach, hold, retract, manner, body } = props;
  const phrase = handPhrase({
    beats: [
      {
        name: "stroke",
        hands,
        ...(approach === undefined ? {} : { approach }),
        ...(repeat === undefined ? {} : { repeat }),
        ...(hold === undefined ? {} : { hold }),
      },
    ],
    ...(retract === undefined ? {} : { retract }),
    ...(manner === undefined ? {} : { manner }),
  });
  const leave: string = hold !== undefined
    ? "strokeLeave"
    : repeat !== undefined
      ? "strokeEnd"
      : "stroke";
  return gesturePlay(name, phrase, "stroke", [
    ...besides({ ...body, reached: "stroke", leave }),
    ...more,
  ]);
}

/** Companion types of {@link handGesture}. */
export namespace handGesture {
  /** The times of the hands. */
  export interface ITiming extends IAutoMovieMotionHumanTemplateParams {
    /** Seconds or steady pace from rest to the gesture. The performer's `style.transport` when absent. */
    readonly approach?: IAutoMovieMotionHumanReachTiming;

    /**
     * Seconds the gesture stays after its last stroke; none when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly hold?: number;

    /** Seconds or steady pace back to rest; `approach` when absent. */
    readonly retract?: IAutoMovieMotionHumanReachTiming;
  }

  /** The times of the hands and what the rest of the body does with them. */
  export interface IGesture extends ITiming {
    /** The head, the trunk, the face and the gaze; still when absent. */
    readonly body?: besides.IBody;
  }
}
