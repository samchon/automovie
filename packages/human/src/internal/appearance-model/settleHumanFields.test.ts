import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAppearanceFinding } from "./IHumanAppearanceFinding";
import { settleHumanFields } from "./settleHumanFields";

test("a number outside its range takes the nearest one inside, and is named", (): void => {
  const findings: IHumanAppearanceFinding[] = [];
  const group: { a: number; b: number; c: number; d?: number; e: string } = { a: -1, b: 0.5, c: NaN, e: "x" };
  assert.deepEqual(
    settleHumanFields("skin", group, { a: [0, 1], b: [0, 1], c: [0.25, 1], d: [0, 1] }, findings),
    { a: 0, b: 0.5, c: 0.25, e: "x" },
  );
  assert.equal(group.a, -1);
  assert.deepEqual(findings, [
    { path: "skin.a", reason: "-1 is outside 0 to 1, and 0 is drawn." },
    { path: "skin.c", reason: "NaN is outside 0.25 to 1, and 0.25 is drawn." },
  ]);
});
