import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieActionCall, IAutoMovieMotion } from "@automovie/interface";

import { readShotSynthesis } from "./readShotSynthesis";

describe("readShotSynthesis", (): void => {
  test("reads the entered motion and null for an absent action or actor", (): void => {
    const motion = { duration: 1 } as unknown as IAutoMovieMotion;
    const entered: IAutoMovieActionCall = { verb: "nod", actor: "a" } as unknown as IAutoMovieActionCall;
    const absent: IAutoMovieActionCall = { verb: "nod", actor: "a" } as unknown as IAutoMovieActionCall;
    const read = readShotSynthesis(new Map([[entered, new Map([["a", motion]])]]));
    assert.equal(read(entered, "a"), motion);
    assert.equal(read(entered, "b"), null);
    // Rows are keyed by the call itself, not by an equal value.
    assert.equal(read(absent, "a"), null);
  });
});
