import type { IAutoMovieGarmentCut } from "@automovie/interface";
import assert from "node:assert/strict";

import { measureGarmentGirth } from "./measureGarmentGirth";

/** Check that the opening fits the requested girth with at most 20% ease. */
export function assertGarmentGirth(cut: IAutoMovieGarmentCut, opening: string, girth: number): void {
  const round = measureGarmentGirth(cut, opening);
  assert.ok(round >= girth * (1 - 1e-6) && round <= 1.2 * girth, `${opening} measures ${round} m for ${girth} m`);
}
