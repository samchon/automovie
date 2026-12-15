import { AutoMovieCoreKeyframeSearch } from "@automovie/core";

import { AutoMovieArchetypeEquineBank } from "../../animals/equine/AutoMovieArchetypeEquineBank";
import type { IEquineBankPitchSpan } from "./IEquineBankPitchSpan";
import { prepareShareEquineBankArchetype } from "./prepareShareEquineBankArchetype";

/**
 * The trunk's pitch the slides add at a film second, degrees, positive
 * nose-down: the active slide's sit by its share.
 */
export function preparePitchEquineBankArchetype(
  windows: readonly AutoMovieArchetypeEquineBank.IWindow[],
): (t: number) => number {
  const holding: (t: number) => IEquineBankPitchSpan | undefined =
    AutoMovieCoreKeyframeSearch.prepareFirstContaining(
      windows.map(
        (window: AutoMovieArchetypeEquineBank.IWindow): IEquineBankPitchSpan => ({
          start: window.from,
          end: window.to,
          window,
          share: prepareShareEquineBankArchetype([window]),
        }),
      ),
    );
  return (t: number): number => {
    // A slide holds the seconds strictly inside both of its ends.
    const span: IEquineBankPitchSpan | undefined = holding(t);
    if (span === undefined || t <= span.start) return 0;
    return -span.window.sit * span.share(t);
  };
}
