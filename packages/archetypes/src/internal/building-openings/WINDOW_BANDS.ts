import type { AutoMovieArchetypeWindow } from "../../architecture/building/AutoMovieArchetypeWindow";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { WINDOW_HANDLE } from "./WINDOW_HANDLE";
import { WINDOW_SHARED } from "./WINDOW_SHARED";

/**
 * Applicable dimensions by sash kind. Casements draw a swing angle and
 * sliding kinds draw a linear travel.
 */
export const WINDOW_BANDS: Readonly<
  Record<
    AutoMovieArchetypeWindow.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeWindow.Dimension, IAutoMovieArchetypeBand>>
    >
  >
> = {
  casement: {
    ...WINDOW_SHARED,
    handleHeight: WINDOW_HANDLE,
    swing: AutoMovieArchetypeBand.of(
      "degrees",
      90,
      90,
      "Truth Hardware Entrygard operator, sash opening out to 90 degrees, specification seen only in search results",
      true,
    ),
  },
  hung: {
    ...WINDOW_SHARED,
    travel: AutoMovieArchetypeBand.metres(
      0.4,
      0.45,
      "half the opening's height, the run of a single-hung sash, not read at a source",
      true,
    ),
  },
  sliding: {
    ...WINDOW_SHARED,
    handleHeight: WINDOW_HANDLE,
    travel: AutoMovieArchetypeBand.metres(
      0.28,
      0.3,
      "half the opening's width, the run of a sliding sash, not read at a source",
      true,
    ),
  },
};
