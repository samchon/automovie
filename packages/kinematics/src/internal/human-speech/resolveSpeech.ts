import type { IAutoMovieMotionSpeechCue } from "@automovie/interface";

import type { ISpokenLine } from "./ISpokenLine";
import { speechClock } from "./speechClock";

/**
 * Read an instant of a placed line on the film clock. Null when the line lacks
 * that occurrence, or its voice stops before it.
 */
export function resolveSpeech(
  { speech, start, end }: ISpokenLine,
  { anchor, index = 0 }: Pick<IAutoMovieMotionSpeechCue, "anchor" | "index">,
): number | null {
  const { words, phrases } = speech;
  const at: (frame: number) => number = speechClock({ speech, start });
  function seconds(): readonly number[] {
    switch (anchor) {
      case "start":
        return [start];
      case "end":
        return [end];
      case "word":
        return words.map((word) => at(word.startFrame));
      case "stress":
        return words.flatMap(({ stress }) => stress ? [at(stress.frame)] : []);
      case "phraseStart":
        return phrases.map((phrase) => at(phrase.startFrame));
      case "phraseEnd":
        return phrases.map((phrase) => at(phrase.endFrame));
      case "pause":
        return phrases.slice(1).flatMap((phrase, i) => {
          const { endFrame } = phrases[i]!;
          return phrase.startFrame > endFrame
            ? [at((endFrame + phrase.startFrame) / 2)]
            : [];
        });
    }
  }
  const second: number | undefined = seconds()[index];
  return second === undefined || second > end ? null : second;
}
