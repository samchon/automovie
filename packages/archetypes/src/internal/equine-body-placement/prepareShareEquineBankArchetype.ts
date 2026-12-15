import {
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreMotionSampling,
} from "@automovie/core";

import { AutoMovieArchetypeEquineBank } from "../../animals/equine/AutoMovieArchetypeEquineBank";
import type { IEquineBankSpan } from "./IEquineBankSpan";

/** How far the horse is sat back at a film second, from zero to one. */
export function prepareShareEquineBankArchetype(
  windows: readonly AutoMovieArchetypeEquineBank.IWindow[],
): (t: number) => number {
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const holding: (t: number) => IEquineBankSpan | undefined =
    AutoMovieCoreKeyframeSearch.prepareFirstContaining(
      windows.map(
        (window: AutoMovieArchetypeEquineBank.IWindow): IEquineBankSpan => ({
          start: window.from,
          end: window.to,
          window,
        }),
      ),
    );
  return (t: number): number => {
    // A slide holds the seconds strictly inside both of its ends.
    const span: IEquineBankSpan | undefined = holding(t);
    if (span === undefined || t <= span.start) return 0;
    const window: AutoMovieArchetypeEquineBank.IWindow = span.window;
    return share(
      Math.min(
        1,
        (t - window.from) / window.entry,
        (window.to - t) / window.exit,
      ),
    );
  };
}
