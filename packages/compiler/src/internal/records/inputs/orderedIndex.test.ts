import assert from "node:assert/strict";
import { test } from "vitest";

import { DECLARATION_KINDS } from "../../session/DECLARATION_KINDS";
import { box } from "../../test/box";
import type { IForest } from "./IForest";
import { collectionKey } from "./collectionKey";
import { emptyForest } from "./emptyForest";
import { stage } from "./stage";

/** Count slots introduced by this version, including directory pages. */
function slots(page: unknown, prior?: unknown): number {
  if (page === prior || !Array.isArray(page)) return 0;
  let total = page.length;
  for (let i = 0; i < page.length; ++i)
    total += slots(page[i], Array.isArray(prior) ? prior[i] : undefined);
  return total;
}

test.each([
  [8, 10, 6],
  [16, 20, 8],
  [65, 89, 14],
])("editing adjacent members of %i models copies one path per index", (count, cold, changedSlots) => {
  const boxes = Array.from({ length: count }, (_, i) => ({ ...box(i + 1), id: "id" + i }));
  const original = stage(emptyForest(DECLARATION_KINDS, 1), boxes, 2).value;
  const key = collectionKey("model");
  const changed = { ...box(1000), id: "id0" };
  const other = { ...box(1010), id: "id1" };
  const next = stage(original, { update: [changed] }, 3).value;
  const pair = stage(original, { update: [changed, other] }, 4).value;
  for (const pick of [
    (forest: IForest) => forest.roots,
    (forest: IForest) => forest.collections.get(key)!.members,
  ]) {
    const initial = pick(original);
    const page: unknown = Reflect.get(initial, "page");
    assert.ok(Array.isArray(page));
    assert.equal(slots(page), cold);
    for (const edited of [next, pair]) {
      const index = pick(edited);
      assert.equal(Reflect.get(index, "positions"), Reflect.get(initial, "positions"));
      assert.equal(slots(Reflect.get(index, "page"), page), changedSlots);
    }
  }
  assert.deepEqual(pair.collections.get(key)!.members.get("id1")!.data, other);
  assert.deepEqual(next.collections.get(key)!.members.get("id1")!.data, boxes[1]);
});
