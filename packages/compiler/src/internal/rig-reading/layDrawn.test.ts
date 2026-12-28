import assert from "node:assert/strict";
import { test } from "vitest";

import { layDrawn } from "./layDrawn";

test("a link gets how far it is drawn outside its solids only where that is known", (): void => {
  const links = ["root", "arm"].map((id) => ({ id, mass: null, solids: [] }));
  assert.deepEqual(layDrawn(links, { arm: 2 }).map((one) => one.drawn), [undefined, 2]);
});
