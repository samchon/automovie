import assert from "node:assert/strict";
import { test } from "vitest";

import { linkWay } from "./linkWay";

test("goes from one link to the other over what carries both, without it", (): void => {
  // 0 carries 1 and 2, 1 carries 3, 3 carries 4.
  const links: readonly { readonly parent: number }[] = [-1, 0, 0, 1, 3].map((parent) => ({ parent }));
  assert.deepEqual(linkWay(links, 4, 2), [4, 3, 1, 2]);
  assert.deepEqual(linkWay(links, 2, 4), [2, 1, 3, 4]);
  assert.deepEqual(linkWay(links, 1, 4), [3, 4]);
  assert.deepEqual(linkWay(links, 3, 3), []);
});
