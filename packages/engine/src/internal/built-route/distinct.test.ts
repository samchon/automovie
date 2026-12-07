import assert from "node:assert/strict";
import { test } from "vitest";
import { distinct } from "./distinct";

test("drops consecutive repeats and keeps a later return", () => {
  const a = { x: 0, y: 0, z: 0 };
  const b = { x: 1, y: 0, z: 0 };
  assert.deepEqual(distinct([a, { ...a }, b, b, a]), [a, b, a]);
  assert.deepEqual(distinct([]), []);
});
