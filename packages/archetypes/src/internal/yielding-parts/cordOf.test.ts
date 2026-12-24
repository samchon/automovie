import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cordOf } from "./cordOf";

const MATTER = {
  stretch: null,
  bend: 0.0004,
  twist: 0.0002,
  damping: 0.9,
  source: "test",
};

describe("cordOf", () => {
  test("leaves a cord without measured matter rigid", () => {
    assert.deepEqual(cordOf(undefined, ["end"]), {});
  });

  test("holds the cord at its sites and lets the parts on it go along", () => {
    assert.deepEqual(cordOf(MATTER, ["end"], ["pendant"]), {
      yields: { type: "cord", matter: MATTER, held: ["end"], carries: ["pendant"] },
    });
  });

  test("states no part on a bare cord", () => {
    assert.deepEqual(cordOf(MATTER, []), {
      yields: { type: "cord", matter: MATTER, held: [] },
    });
  });
});
