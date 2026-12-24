import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IStep } from "../human-layers/IStep";
import { holdsWhole } from "../human-layers/holdsWhole";
import { layerShare } from "../human-layers/layerShare";
import { prepareSteps } from "../human-layers/prepareSteps";
import { spokenAccents } from "../human-speech/spokenAccents";
import type { IFaceSource } from "./IFaceSource";

/** Seconds of the brows' way up to an accent and back. Authored: no study found gives both ways. */
const RAISE = { to: 0.2, back: 0.35 } as const;

/**
 * Prepare how far a performer's accents raise the brows at any film second, from
 * 0 to 1; null while none does. Accents that follow closely add up on the way.
 */
export function prepareAccentedBrows(
  { speech, cadences }: Pick<IFaceSource, "speech" | "cadences">,
  interval: IAutoMovieMotionInterval,
): ((second: number) => number) | null {
  const readers = cadences.flatMap((window) => {
    const steps: IStep[] = [];
    if (window.brow > 0) for (
      const { second, strength } of
      spokenAccents(speech)
    ) {
      const start: number = second - RAISE.to;
      const end: number = second + RAISE.back;
      const change: number = window.brow * strength;
      if (holdsWhole(window, interval, { start, end }))
        steps.push({ start, end: second, change }, { start: second, end, change: -change });
    }
    return steps.length ? [{ window, read: prepareSteps(steps.sort((a, b) => a.start - b.start)) }] : [];
  });
  if (!readers.length) return null;
  return (second) => Math.min(
    1,
    readers.reduce(
      (sum, { window, read }) => sum + layerShare(window, second) * read(second),
      0,
    ),
  );
}
