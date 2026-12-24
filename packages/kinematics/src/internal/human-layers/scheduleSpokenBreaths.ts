import type { ISpokenPhrase } from "../human-speech/ISpokenPhrase";
import type { ISpokenBreath } from "./ISpokenBreath";
import { breathDemand } from "./breathDemand";

/**
 * Lay out the breaths that carry a performer's phrases. One is taken before the
 * first phrase and in every pause that leaves time for it, so none falls inside
 * a phrase. It is as deep as the phrases until the next one need, and let out
 * over them alone.
 *
 * @param phrases The performer's phrases in time order.
 * @param depth The least depth of a breath taken at a second, in resting breaths.
 */
export function scheduleSpokenBreaths(
  phrases: readonly ISpokenPhrase[],
  depth: (second: number) => number,
): readonly ISpokenBreath[] {
  const groups: ISpokenPhrase[][] = [];
  for (const phrase of phrases) {
    const group: ISpokenPhrase[] | undefined = groups.at(-1);
    if (group && phrase.start - group.at(-1)!.end < PAUSE_SECONDS)
      group.push(phrase);
    else groups.push([phrase]);
  }
  return groups.map((group, i) => {
    const opening: number = group[0]!.start;
    const start: number = Math.max(opening - INSPIRATION_SECONDS, groups[i - 1]?.at(-1)?.end ?? -Infinity);
    const voiced: number = group.reduce((sum, phrase) => sum + phrase.end - phrase.start, 0);
    const taken: number = Math.min(breathDemand.DEEPEST, Math.max(depth(start), VOICED * voiced));
    return {
      start, end: group.at(-1)!.end,
      steps: [
        { start, end: opening, change: taken },
        ...group.map((phrase) =>
          ({ start: phrase.start, end: phrase.end, change: -taken * (phrase.end - phrase.start) / voiced })),
      ],
    };
  });
}

/** The shortest pause in which a speaker breathes in. Authored. */
const PAUSE_SECONDS: number = 0.35;

/** The longest breath in before a phrase. Authored: a speaker breathes in quickly. */
const INSPIRATION_SECONDS: number = 0.45;

/**
 * Resting breaths let out in one second of voice. Authored: about a fifth of a
 * litre, against the half litre of a resting breath.
 */
const VOICED: number = 0.4;
