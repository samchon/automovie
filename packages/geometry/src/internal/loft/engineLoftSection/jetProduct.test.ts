import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { jetProduct } from "./jetProduct";
import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";

describe("jetProduct", () => {
  const a: IAutoMovieLoftSectionJet = { p: [1, 2], t: [3, 4], tt: [5, 6], s: [7, 8], ss: [9, 10], st: [11, 12] };
  const b: IAutoMovieLoftSectionJet = { p: [0, 0], t: [0, 0], tt: [0, 0], s: [0, 0], ss: [0, 0], st: [0, 0] };

  test("weighs the phase jet by the shares alone", () => {
    const out = jetProduct(a, b, [0.5, 0.5, 2, 3]);
    assert.deepEqual([out.p, out.t, out.tt], [
      [0.5, 1],
      [1.5, 2],
      [2.5, 3],
    ]);
  });

  test("adds the share's station derivatives by the product rule", () => {
    // w a + (1 - w) b with w' = 2 and w'' = 3 against b = 0.
    const out = jetProduct(a, b, [0.5, 0.5, 2, 3]);
    assert.deepEqual(out.s, [0.5 * 7 + 2 * 1, 0.5 * 8 + 2 * 2]);
    assert.deepEqual(out.ss, [0.5 * 9 + 2 * 2 * 7 + 3 * 1, 0.5 * 10 + 2 * 2 * 8 + 3 * 2]);
    assert.deepEqual(out.st, [0.5 * 11 + 2 * 3, 0.5 * 12 + 2 * 4]);
  });
});
