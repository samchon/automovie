import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import { AutoMovieArchetypeEquineBank } from "../../animals/AutoMovieArchetypeEquineBank";

import { prepareShareEquineBankArchetype } from "./prepareShareEquineBankArchetype";
import type { IEquineBankSpan } from "./IEquineBankSpan";

/**
 * The trunk's pitch the slides add at a film second, degrees, positive
 * nose-down: the active slide's sit by its share.
 */
export function preparePitchEquineBankArchetype(
  windows: readonly AutoMovieArchetypeEquineBank.IWindow[],
): (t: number) => number {
  const holding: (t: number) => IPitchSpan | undefined =
    AutoMovieEngineKeyframeSearch.prepareFirstContaining(
      windows.map(
        (window: AutoMovieArchetypeEquineBank.IWindow): IPitchSpan => ({
          start: window.from,
          end: window.to,
          window,
          share: prepareShareEquineBankArchetype([window]),
        }),
      ),
    );
  return (t: number): number => {
    // A slide holds the seconds strictly inside both of its ends.
    const span: IPitchSpan | undefined = holding(t);
    if (span === undefined || t <= span.start) return 0;
    return -span.window.sit * span.share(t);
  };
}

/**
   * A slide's span with the reader of its share.
   */
interface IPitchSpan extends IEquineBankSpan {
  share: (t: number) => number;
}
