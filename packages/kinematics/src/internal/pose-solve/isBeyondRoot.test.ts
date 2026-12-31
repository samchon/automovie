import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import { isBeyondRoot } from "./isBeyondRoot";

const BODIES = [{ root: true, first: 0 }] as unknown as readonly IPoseProblem.IBody[];

/** The six rows that place the root whole and meet it. */
const PLACED: readonly IPoseRow[] = ["x", "y", "z", "turnX", "turnY", "turnZ"].map(
  (part, unknown) => ({
    part, lower: 0, upper: 0, change: Float64Array.from({ length: 6 }, (_, one) => (one === unknown ? 1 : 0)),
  }) as unknown as IPoseRow,
);

/** The bound of one limb that the way of the root changes. */
function limb(lower: number, upper: number): IPoseRow {
  return { part: "reach", implied: true, lower, upper, change: Float64Array.from([1, 0, 0, 0, 0, 0]) } as unknown as IPoseRow;
}

describe("A place that no root serves", (): void => {
  const cases: readonly (readonly [name: string, row: IPoseRow, beyond: boolean])[] = [
    ["farther than the stretched limb", limb(-20, -2), true],
    ["nearer than the folded limb", limb(2, 20), true],
    ["just within the stretched limb", limb(-20, -1), false],
    ["just within the folded limb", limb(1, 20), false],
  ];

  for (const [name, row, beyond] of cases)
    test(`is told for a place ${name}: ${beyond}`, (): void => {
      assert.equal(isBeyondRoot({ bodies: BODIES }, { rows: [[...PLACED, row]] }), beyond);
    });
});
