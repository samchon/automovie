import assert from "node:assert/strict";
import { test } from "vitest";

import { type IRow, strayRow } from "./strayRow";

const square = (at: number, half: number): IRow => ({ at, reach: [half, half, half, half] });
const STATED = [
  { ...square(0, 1), level: false }, { ...square(1, 2), level: true },
  { ...square(3, 2), level: false }, { ...square(4, 1), level: false },
];

test("a drawn row strays when it reaches beyond both neighbours or hangs back between two equal ones", (): void => {
  assert.equal(strayRow(STATED, [...STATED, square(0.5, 1.4), square(2, 2), square(3.5, 1.9)]), undefined);
  // A swelling, the waist of a held middle body and a section that misses its own statement.
  assert.match(strayRow(STATED, [square(0.5, 2.1)])!, /2\.1 for 2 .* at 0\.5/);
  assert.match(strayRow(STATED, [square(2, 1.9)])!, /1\.9 for 2 .* at 2/);
  assert.match(strayRow(STATED, [square(4, 0.9)])!, /0\.9 for 1 .* at 4/);
});
