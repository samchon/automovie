import assert from "node:assert/strict";
import { test } from "vitest";

import { linkWay } from "./linkWay";

test("goes from one link to the other over what carries both, without it", (): void => {
  // 0 carries 1 and 2, 1 carries 3, 3 carries 4.
  const links: readonly { readonly parent: number }[] = [-1, 0, 0, 1, 3].map((parent) => ({ parent }));
  assert.deepEqual(linkWay(links, 4, 2), [{ link: 4, up: true }, { link: 3, up: true }, { link: 1, up: true }, { link: 2, up: false }]);
  assert.deepEqual(linkWay(links, 2, 4), [{ link: 2, up: true }, { link: 1, up: false }, { link: 3, up: false }, { link: 4, up: false }]);
  assert.deepEqual(linkWay(links, 1, 4), [{ link: 3, up: false }, { link: 4, up: false }]);
  assert.deepEqual(linkWay(links, 3, 3), []);
});
