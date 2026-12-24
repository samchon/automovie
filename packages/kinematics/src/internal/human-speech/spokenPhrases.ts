import type { ISpokenLine } from "./ISpokenLine";
import type { ISpokenPhrase } from "./ISpokenPhrase";
import { speechClock } from "./speechClock";

/** The phrases one performer speaks, in time order. A cut line ends its last one at the cut. */
export function spokenPhrases(
  lines: readonly ISpokenLine[],
): readonly ISpokenPhrase[] {
  return lines.flatMap((line) => {
    const at: (frame: number) => number = speechClock(line);
    return line.speech.phrases.flatMap(
      ({ startFrame, endFrame, ending }): readonly ISpokenPhrase[] => {
        const start: number = at(startFrame);
        const end: number = at(endFrame);
        if (start >= line.end) return [];
        return [
          end > line.end
            ? { start, end: line.end, ending: null }
            : { start, end, ending },
        ];
      },
    );
  });
}
