import assert from "node:assert/strict";
import { test } from "vitest";

import { createDatabase } from "./createDatabase";
import { measureValue } from "./measureValue";

interface INested {
  next?: INested;
  readonly place: { readonly x: number; readonly y: number };
}

/** Records that lie in each other, the outermost first, and all hold the same place. */
function nest(count: number): readonly [INested, ...INested[]] {
  const place = { x: 1, y: 2 };
  const all: INested[] = Array.from({ length: count }, () => ({ place }));
  all.slice(1).forEach((inner, index) => { all[index]!.next = inner; });
  return all as [INested, ...INested[]];
}

test("data that holds itself is refused at every depth, and a part that two hold is not", (): void => {
  const db = createDatabase();
  try {
    const { store } = db;
    for (const depth of [1, 2, 40, 100]) {
      const all = nest(depth);
      // Each record counts itself and its place with two numbers, and the kept value is the one that came.
      const { value, bytes } = measureValue(store, all[0]);
      assert.equal(value, all[0]);
      assert.equal(bytes, depth * 4 * 8);
      for (const back of new Set([0, depth >> 1, depth - 1])) {
        all.at(-1)!.next = all[back]!;
        assert.throws(() => measureValue(store, all[0]), /Recursive compiler data/u, `from ${depth} to ${back}`);
        assert.throws(() => measureValue(store, new Map([["list", [all[0]]]])), /Recursive compiler data/u);
      }
    }
  } finally {
    db.close();
  }
});
