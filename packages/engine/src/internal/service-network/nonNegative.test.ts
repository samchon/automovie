import assert from "node:assert/strict";
import { test } from "vitest";
import { nonNegative } from "./nonNegative";

const sink = () => { const pushed: unknown[][] = []; return { pushed, out: { push: (...args: unknown[]): void => void pushed.push(args) } }; };

test("refuses negatives and passes zero", () => {
  const { pushed, out } = sink();
  nonNegative(0, "p", "fall", out);
  nonNegative(-0.5, "q", "fall", out);
  assert.deepEqual(pushed, [["range", "q", "fall must be >= 0, but was -0.5", -0.5]]);
});
