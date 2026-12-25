import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { rootsBetween } from "./rootsBetween";

/** `(x - 0.1) (x - 0.4) (x - 0.7)`. */
const CUBIC = [-0.028, 0.39, -1.2, 1] as const;

test("each root lies within the stated width, and one outside is none", (): void => {
  for (const near of [1e-3, 1e-9]) {
    const roots = rootsBetween(CUBIC, 0, 0.5, near);
    assert.equal(roots.length, 2);
    [0.1, 0.4].forEach((root, index) => assert.ok(nclose(roots[index]!, root, near)));
  }
});

test("a width below the step of a number ends too", (): void => {
  const roots = rootsBetween([-1e9 - 0.3, 1], 0, 2e9, 0);
  assert.ok(nclose(roots[0]!, 1e9 + 0.3, 1e-6));
});
