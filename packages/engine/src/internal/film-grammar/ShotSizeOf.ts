import type { IAutoMovieNormalizedGrammarShot } from "@automovie/interface";

import type { Framing } from "./Framing";

/**
 * Reads a shot's measured size at one boundary, measuring each pair once.
 */
export type ShotSizeOf = (
  shot: IAutoMovieNormalizedGrammarShot,
  boundary: "start" | "end",
) => Framing;
