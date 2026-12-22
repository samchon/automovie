import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometrySpeechOperations as Speech,
} from "@automovie/geometry";
import type {
  AutoMovieViseme,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieDialogueMouthRange,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";

import type { ISpokenLine } from "./ISpokenLine";
import type { IVoice } from "./IVoice";

/**
 * How far the jaw opens in a voice 10 dB louder, against conversation: the
 * opening displacement of 6.06 mm against 4.86 mm that Huber and Chandrasekaran
 * measured on speakers told to aim 10 dB above a comfortable loudness ("Effects
 * of increasing sound pressure level on lip and jaw movement parameters and
 * consistency in young adults", JSLHR 49, 2006, table 1). Every further 10 dB
 * is taken to widen it by the same factor.
 */
const OPENING_PER_TEN_DECIBELS: number = 6.06 / 4.86;

/** The visemes whose lips close or meet the teeth however little is articulated. */
const CLOSED: ReadonlySet<AutoMovieViseme> = new Set(["PP", "FF"]);

/**
 * Prepare one performer's mouth: a reader of all their lines at any film
 * second. A cut line ends its last viseme at the cut, and the mouth closes
 * after it as after any other end.
 */
export function prepareVoice(lines: readonly ISpokenLine[]): (second: number) => IVoice {
  const readers = lines.map(({ speech, start, end }) => {
    const { fps, articulation = 1, volume = 0 } = speech;
    const opening: number = speech.ranges[0]!.startFrame;
    const last: number = opening + (end - start) * fps;
    const ranges: readonly Context.IData<IAutoMovieDialogueMouthRange>[] = speech.ranges
      .filter((range) => range.startFrame < last)
      .map((range) => ({ ...range, endFrame: Math.min(range.endFrame, last) }));
    const read: (frame: number) => IAutoMovieHumanVisemeWeights = Speech.prepareVisemes(ranges, fps);
    return {
      articulation, effort: Math3.pow(OPENING_PER_TEN_DECIBELS, volume / 10),
      at: (second: number): IAutoMovieHumanVisemeWeights => read(opening + (second - start) * fps),
    };
  });
  return (second): IVoice => {
    const visemes: Map<AutoMovieViseme, number> = new Map();
    let share: number = 0;
    let effort: number = 0;
    for (const line of readers) {
      let spoken: number = 0;
      for (const [viseme, weight] of Object.entries(line.at(second)) as [AutoMovieViseme, number][]) {
        if (viseme === "sil") continue;
        spoken += weight;
        visemes.set(viseme, (visemes.get(viseme) ?? 0) + weight * (CLOSED.has(viseme) ? 1 : line.articulation));
      }
      share += spoken;
      effort += spoken * line.effort;
    }
    // Two lines that follow at once share the mouth where they meet.
    const crowd: number = Math.max(1, share);
    return {
      visemes: new Map([...visemes].map(([viseme, weight]) => [viseme, weight / crowd])),
      share: share / crowd,
      effort: share > 0 ? effort / share : 1,
    };
  };
}
