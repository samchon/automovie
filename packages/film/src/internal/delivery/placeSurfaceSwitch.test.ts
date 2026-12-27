import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmOperations } from "../../operations/AutoMovieFilmOperations";

describe("placeSurfaceSwitch", (): void => {
  const { placeSurfaceSwitch } = AutoMovieFilmOperations.transport();

  test("takes the coarsest binary fraction of the gap that every clip stores exactly", (): void => {
    assert.equal(placeSurfaceSwitch(0.98, 1.02, [0]), 1);
    assert.equal(placeSurfaceSwitch(0.3, 0.4, [0]), 0.375);
    assert.equal(placeSurfaceSwitch(0.3, 0.5, [0]), 0.5);
    assert.equal(placeSurfaceSwitch(0.3, 0.4, [0.25, 0]), 0.375);
    // The clip stores 0.28125. The coarser 0.25 falls on 0.35, whose difference from 0.1 rounds.
    assert.equal(placeSurfaceSwitch(0.3, 0.4, [0.1]), 0.38125);
  });

  test("answers null when no second of the gap fits every clip", (): void => {
    // A binary32 second of the first clip lies no binary32 number behind the binary64 0.1.
    assert.equal(placeSurfaceSwitch(0.3, 0.4, [0, 0.1]), null);
    // A binary64 step below the binary32 step at 1 holds no such number.
    assert.equal(placeSurfaceSwitch(1 + 2 ** -40, 1 + 2 ** -39, [0]), null);
    // The first second is excluded, so an empty gap holds none.
    assert.equal(placeSurfaceSwitch(1, 1, [0]), null);
  });
});
