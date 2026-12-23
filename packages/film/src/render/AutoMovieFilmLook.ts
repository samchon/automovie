import type { IAutoMovieFilmLook } from "@automovie/interface";

import { applyFilmLook } from "../internal/render/applyFilmLook";
import { findFilmLookFault } from "../internal/render/findFilmLookFault";

/** Checks a colourist's look and computes what it does to a colour. */
export namespace AutoMovieFilmLook {
  /**
   * The picture value `look` gives `color`.
   *
   * `color` is the encoded picture for a look indexed by the picture, and light
   * with display white at 1 for one indexed by stops. The look must have no
   * fault.
   */
  export function apply(
    look: IAutoMovieFilmLook,
    color: readonly [number, number, number],
  ): [number, number, number] {
    return applyFilmLook(look, color);
  }

  /** What keeps `look` from being drawn, in words, or null when nothing does. */
  export function findFault(look: IAutoMovieFilmLook): string | null {
    return findFilmLookFault(look);
  }
}
