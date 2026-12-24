import { AutoMovieGeometryRandom as Random } from "@automovie/geometry";
import type {
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { ISpokenPhrase } from "../human-speech/ISpokenPhrase";
import { spokenPhrases } from "../human-speech/spokenPhrases";
import { motionFailure } from "../motion/motionFailure";
import type { IBlink } from "./IBlink";
import type { IFaceSource } from "./IFaceSource";
import type { IGazeShift } from "./IGazeShift";
import { readBlink } from "./readBlink";
import { scheduleBlinks } from "./scheduleBlinks";

/**
 * Prepare how far a performer's living eyes are closed at any film second.
 *
 * @param source The performer's face with the windows that ask for blinks.
 * @param shifts The performer's shifts of gaze, in time order.
 * @param authored How far the actions alone close the more open lid.
 */
export function prepareBlinks(
  source: Pick<IFaceSource, "performer" | "seed" | "eyes" | "speech" | "cadences">,
  shifts: readonly IGazeShift[],
  authored: (second: number) => number,
): IAutoMovieResult<(second: number) => number, Registry.IRelative<string>, null> {
  const { performer, seed, eyes, speech, cadences } = source;
  const phrases: readonly ISpokenPhrase[] = eyes.length
    ? spokenPhrases(speech)
    : [];
  function waiting(second: number): number {
    return cadences.find((window) => second >= window.start && second <= window.end)?.waiting ??
      0;
  }
  const blinks: IBlink[] = [];
  for (
    const [i, { index, start, end, rate, coupled, doubled, held }] of
    eyes.entries()
  ) {
    const path: readonly (string | number)[] = [
      "performers",
      performer,
      "layers",
      index,
    ];
    if (seed === undefined)
      return motionFailure("motion.layer", "reference", performer, "a performer with a declared seed",
        `The blinks of ${performer} are drawn, and the performer has no seed.`, ["performers", performer, "seed"]);
    if (rate !== undefined && rate * (1 + doubled) >= scheduleBlinks.FASTEST)
      return motionFailure("motion.layer", "parameter", rate, "a blink rate that leaves the eyes open between blinks",
        `${rate} blinks a minute leave no time between two blinks.`, [...path, "blinkRate"]);
    if (
      eyes.slice(0, i).some((other) => start < other.end && other.start < end)
    )
      return motionFailure("motion.layer", "conflict", index, "one source of blinks at a time",
        `Two layers of ${performer} blink over the same seconds.`, path);
    blinks.push(...scheduleBlinks({
      start, end, rate, coupled, doubled, held, shifts, phrases, waiting,
      seed: Random.deriveSeed(String(seed), performer, "eyes", String(index)),
      closed: (blink) => Math.max(authored(blink.start), authored(blink.closed), authored(blink.end)) > 0.5,
    }));
  }
  blinks.sort((a, b) => a.start - b.start);
  return { success: true, value: (second) => {
    let low: number = 0, high: number = blinks.length;
    while (low < high) {
      const middle: number = (low + high) >> 1;
      if (blinks[middle]!.start <= second) low = middle + 1;
      else high = middle;
    }
    return low ? readBlink(blinks[low - 1]!, second) : 0;
  } };
}
