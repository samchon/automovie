import type { IAutoMovieNormalizedGrammarShot } from "@automovie/interface";

import type { Framing } from "./Framing";
import type { ShotSizeOf } from "./ShotSizeOf";
import { measureGrammarShotSize } from "./measureGrammarShotSize";

/**
 * A size reader that measures each shot boundary at most once per read; the
 * shot-size check, the jump-cut comparison and both re-establishing checks ask
 * for the same boundaries.
 */
export function memoizedShotSize(): ShotSizeOf {
  const sizes: Map<
    IAutoMovieNormalizedGrammarShot,
    Partial<Record<"start" | "end", Framing>>
  > = new Map();
  return (
    shot: IAutoMovieNormalizedGrammarShot,
    boundary: "start" | "end",
  ): Framing => {
    let known: Partial<Record<"start" | "end", Framing>> | undefined =
      sizes.get(shot);
    if (known === undefined) {
      known = {};
      sizes.set(shot, known);
    }
    const cached: Framing | undefined = known[boundary];
    if (cached !== undefined) return cached;
    const measured: Framing = measureGrammarShotSize(shot, boundary);
    known[boundary] = measured;
    return measured;
  };
}
