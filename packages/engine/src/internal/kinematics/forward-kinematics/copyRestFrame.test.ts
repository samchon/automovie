import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRestFrame } from "@automovie/interface";

import { copyRestFrame } from "./copyRestFrame";

describe("copyRestFrame", () => {
  test("copies each given axis frame into fresh records and omits absent axes", () => {
    const input: IAutoMovieRestFrame = {
      flexion: { sign: -1, neutral: 12 },
      twist: { sign: 1, neutral: -3 },
    };
    const copy: IAutoMovieRestFrame = copyRestFrame(input);
    assert.deepEqual(copy, input);
    assert.equal("abduction" in copy, false);
    assert.notEqual(copy.flexion, input.flexion);
    input.flexion!.neutral = 99;
    assert.equal(copy.flexion!.neutral, 12);
  });

  test("copies an empty frame to an empty frame", () => {
    assert.deepEqual(copyRestFrame({}), {});
  });
});
