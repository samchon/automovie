import assert from "node:assert/strict";
import { test } from "vitest";

import { scrapeSound } from "./scrapeSound";

test("a scrape is one noise of the surface that follows the speed and fades at its end", (): void => {
  const { node, seconds } = scrapeSound(-1, [{ at: 0, value: 1 }, { at: 1, value: 3 }, { at: 2, value: 1 }]);
  assert.equal(seconds, 2);
  assert.ok(node.type === "gain" && typeof node.gain !== "number");
  assert.deepEqual(node.input, { type: "noise", power: -1 });
  const [slow, fast, end] = node.gain;
  assert.ok(Math.abs(fast!.value / slow!.value - 3) < 1e-12);
  assert.deepEqual(end, { at: 2, value: 0 });
});
