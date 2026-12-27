import assert from "node:assert/strict";
import { test } from "vitest";

import { matchHumanSides } from "./matchHumanSides";

test("sides that single precision tells apart differ, and rounding does not", (): void => {
  const match = (length: number): boolean => matchHumanSides({ length: 64, breadth: 28 }, { length, breadth: 28 });
  // Single precision steps by 2^-17 from 64 on.
  assert.deepEqual([64, 64 + 1e-13, 64 + 1 / 0x20000, 64 + 2 / 0x20000].map(match), [true, true, true, false]);
});

test("a place beside the middle plane is not told apart by rounding", (): void => {
  assert.ok(matchHumanSides([70, 900, 0], [70, 900, 1e-14]));
  assert.ok(!matchHumanSides([70, 900, 0], [70, 900, 0.001]));
});

test("a measure that one side alone states tells the sides apart", (): void => {
  assert.ok(!matchHumanSides({ length: 60 }, { length: 60, conchaDepth: 14 }));
  assert.ok(matchHumanSides({ length: 60, conchaDepth: undefined }, { length: 60 }));
});


test("authored sizes and stored joints keep adjacent floats apart", (): void => {
  const next: number = 32 + 1 / 0x40000;
  for (const mode of ["authored", "joint"] as const) assert.equal(matchHumanSides([32], [next], mode), false);
  assert.equal(matchHumanSides(32, 32 + 1e-12, "authored"), false);
  assert.equal(matchHumanSides(32, 32 + 1e-12, "joint"), true);
  assert.equal(matchHumanSides(0, 1e-14, "joint"), true);
});
