import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";

import { readPart } from "./readPart";

/** Assert that a part cannot be weighed, for the stated reason. */
export function refusePart(part: IAutoMoviePart | IAutoMoviePartUse, reason: RegExp): void {
  assert.throws(() => readPart(part, (thing) => void thing.weigh()), reason);
}
