import assert from "node:assert/strict";

import type { IAutoMovieGarmentTopology, IAutoMovieVector2 } from "@automovie/interface";
import { test } from "vitest";

import { heldOpeningBudget } from "./heldOpeningBudget";

test("a sewn rim sums its own chart edges and never the gap between flat panels", (): void => {
  const topology: IAutoMovieGarmentTopology = {
    flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 },
      { x: 11, y: 0 }, { x: 11, y: 1 }, { x: 10, y: 1 }],
    panels: ["a", "a", "a", "b", "b", "b"],
    particles: [0, 1, 3, 1, 2, 3], indices: [0, 1, 2, 3, 4, 5], masses: [1, 1, 1, 1],
    seams: [{ id: "join", a: [1, 2], b: [3, 5], notches: [null, null] }],
    rims: [{ particles: [0, 1, 2, 3], names: ["waist", "waist", "waist", "waist"] }],
  };
  const section: IAutoMovieVector2[] = [
    { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 0, y: 2 },
  ];
  const short: ReturnType<typeof heldOpeningBudget> = heldOpeningBudget(topology, "waist", section, 0.5);
  assert.ok(short && short.maximum < short.minimum);
  assert.ok(short.maximum >= 6 && short.minimum <= 8);
  const equal: ReturnType<typeof heldOpeningBudget> = heldOpeningBudget(topology, "waist", section, 1);
  assert.ok(equal && equal.maximum >= equal.minimum);
  assert.equal(heldOpeningBudget(topology, "neck", section, 1), null);
  assert.equal(heldOpeningBudget({ ...topology, indices: [0, 1, 2] }, "waist", section, 1), null);
});
