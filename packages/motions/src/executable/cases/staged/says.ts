import type { IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionSignal } from "../../../primitives/pose/AutoMovieMotionSignal";

/**
 * A line without a recording: the mouth of a person goes through a row of sounds for so many seconds.
 *
 * The sounds are added to the face that is worn meanwhile. Their order, times and weights are chosen.
 *
 * @param share How much of each sound shows, all of it when absent. Less over a mouth that is open already.
 */
export function says(id: string, person: string, from: IAutoMovieInstantReference, seconds: number, share: number = 1): IAutoMovieStagingGroup {
  const cues: AutoMovieMotionSignal.ISpeak.ICue<Sound>[] = [];
  for (let [index, begin] = [0, 0]; begin < seconds; ++index) {
    const [shape, lasts] = LINE[index % LINE.length]!;
    const end: number = Math.min(seconds, begin + lasts);
    if (shape !== null) cues.push({ shape, begin, end, share });
    begin = end;
  }
  const [first, ...others] = cues;
  return AutoMovieMotionSignal.speak({ id, location: here(), from, body: person, shapes: SOUNDS, owns: [], cues: [first!, ...others], change: 0.07 });
}

/** Mouths of the sounds. */
const SOUNDS = {
  open: [{ of: "jawOpen", value: 0.3 }],
  wide: [{ of: "jawOpen", value: 0.15 }, { of: "mouthStretchLeft", value: 0.25 }, { of: "mouthStretchRight", value: 0.25 }],
  round: [{ of: "jawOpen", value: 0.18 }, { of: "mouthFunnel", value: 0.4 }],
  narrow: [{ of: "jawOpen", value: 0.06 }, { of: "mouthPucker", value: 0.45 }],
  pressed: [{ of: "mouthPressLeft", value: 0.5 }, { of: "mouthPressRight", value: 0.5 }],
  teeth: [{ of: "jawOpen", value: 0.04 }, { of: "mouthLowerDownLeft", value: 0.2 }, { of: "mouthLowerDownRight", value: 0.2 }],
} as const satisfies Readonly<Record<string, readonly AutoMovieMotionSignal.ISpeak.IChange[]>>;

type Sound = keyof typeof SOUNDS;

/** One sound after another with its seconds, and a breath between two groups of words. */
const LINE: readonly (readonly [sound: Sound | null, seconds: number])[] = [
  ["open", 0.14], ["pressed", 0.08], ["wide", 0.12], ["teeth", 0.09], ["round", 0.16], ["teeth", 0.08], ["open", 0.18], [null, 0.12],
  ["narrow", 0.1], ["wide", 0.15], ["pressed", 0.09], ["open", 0.12], ["teeth", 0.1], ["wide", 0.2], [null, 0.22],
];
