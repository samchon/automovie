import assert from "node:assert/strict";
import { test } from "vitest";

import { rebaseHumanSketchCalipers } from "./rebaseHumanSketchCalipers";

test("a changed outline retains independent caliper overrides without modifying the bank", () => {
  const size = { depth: 10, breadth: 12 };
  const before = { ankle: size, calf: size, knee: size };
  const next = { depth: 11, breadth: 14 };
  const input = {
    ankle: { depth: 10, breadth: 15 },
    calf: { depth: 9, breadth: 12 },
    knee: size,
  };
  const result = rebaseHumanSketchCalipers(
    input, before, { ankle: next, calf: next, knee: next }, ["ankle", "calf"],
  );
  assert.deepEqual(result.ankle, { depth: 11, breadth: 15 });
  assert.deepEqual(result.calf, { depth: 9, breadth: 14 });
  assert.equal(result.knee, size);
  assert.equal(input.ankle.depth, 10);
  assert.equal(before.ankle.depth, 10);
});
