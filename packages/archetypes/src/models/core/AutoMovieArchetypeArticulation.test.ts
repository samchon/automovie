import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeArticulation } from "./AutoMovieArchetypeArticulation";

describe("AutoMovieArchetypeArticulation", (): void => {
  test("returns the documented articulation kinds as a fresh unique list", (): void => {
    const kinds = AutoMovieArchetypeArticulation.kinds();
    assert.deepEqual([...kinds].sort(), [
      "button",
      "crank",
      "hinge",
      "knob",
      "pedal",
      "slider",
      "trigger",
      "wheel",
    ]);
    assert.equal(new Set(kinds).size, kinds.length);
    assert.notEqual(AutoMovieArchetypeArticulation.kinds(), kinds);
  });
});
