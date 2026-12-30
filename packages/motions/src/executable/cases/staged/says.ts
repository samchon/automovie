import { AutoMovieHumanSounds } from "@automovie/human";
import type { AutoMovieViseme, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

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
  const cues: AutoMovieMotionSignal.ISpeak.ICue<AutoMovieViseme>[] = [];
  for (let [index, begin] = [0, 0]; begin < seconds; ++index) {
    const [shape, lasts] = LINE[index % LINE.length]!;
    const end: number = Math.min(seconds, begin + lasts);
    if (shape !== null) cues.push({ shape, begin, end, share });
    begin = end;
  }
  const [first, ...others] = cues;
  return AutoMovieMotionSignal.speak({ id, location: here(), from, body: person, shapes: AutoMovieHumanSounds, owns: [], cues: [first!, ...others], change: 0.07, ramp: 0 });
}

/** One sound after another with its seconds, and a breath between two groups of words. */
const LINE: readonly (readonly [sound: AutoMovieViseme | null, seconds: number])[] = [
  ["aa", 0.14], ["PP", 0.08], ["I", 0.12], ["SS", 0.09], ["O", 0.16], ["SS", 0.08], ["aa", 0.18], [null, 0.12],
  ["U", 0.1], ["I", 0.15], ["PP", 0.09], ["aa", 0.12], ["SS", 0.1], ["I", 0.2], [null, 0.22],
];
