import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { sortedBy } from "./sortedBy";

void test("sorts a copy by UTF-16 code units, not locale", (): void => {
  const items = [{ id: "b" }, { id: "B" }, { id: "a" }, { id: "\u00e9" }];
  const sorted = sortedBy(items, (item: { id: string }): string => item.id);
  assert.deepEqual(sorted.map((item) => item.id), ["B", "a", "b", "\u00e9"]);
  assert.deepEqual(items.map((item) => item.id), ["b", "B", "a", "\u00e9"]);
});
