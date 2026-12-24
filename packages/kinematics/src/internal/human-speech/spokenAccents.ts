import type { ISpokenAccent } from "./ISpokenAccent";
import type { ISpokenLine } from "./ISpokenLine";
import { speechClock } from "./speechClock";

/** The accents one performer's voice reaches, in time order. */
export function spokenAccents(
  lines: readonly ISpokenLine[],
): readonly ISpokenAccent[] {
  return lines.flatMap((line) => {
    const at: (frame: number) => number = speechClock(line);
    return line.speech.words
      .flatMap(({ stress }) => stress ? [{ second: at(stress.frame), strength: stress.strength }] : [])
      .filter(({ second }) => second <= line.end);
  });
}
