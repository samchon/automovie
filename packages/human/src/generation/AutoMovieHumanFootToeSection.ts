import type { AutoMovieVector2Tuple } from "@automovie/interface";

import * as implementation from "../internal/digit/humanFootToeSection";

/**
 * A toe's section in its own plane, composed of its two halves on one breadth:
 * the nail side and the pad side, four quintic pieces ({@link AutoMovieHumanFootArc.TOE}) between the
 * dorsal, lateral, plantar and medial points, each point's jet owning its
 * curvature from its neighbours, so the halves meet G2 at the side points, the
 * section's tightest turn. Each piece owns a quarter of the phases, from the
 * dorsal point toward the lateral side.
 */
export namespace AutoMovieHumanFootToeSection {
  /** `[across, up]` points of a section of half breadth `w` and half depths `hd` up and `hp` down. */
  export function of(
    w: number,
    hd: number,
    hp: number,
    count: number,
  ): AutoMovieVector2Tuple[] {
    return implementation.of(w, hd, hp, count);
  }
}
