
import assert from "node:assert/strict";
import { test } from "vitest";
import { insertSorted } from "./insertSorted";

void test("inserts at the code-unit position, before an equal entry", (): void => {
  const list: string[] = ["b", "d"];
  insertSorted(list, "c");
  insertSorted(list, "a");
  insertSorted(list, "e");
  insertSorted(list, "Z");
  assert.deepEqual(list, ["Z", "a", "b", "c", "d", "e"]);
  const empty: string[] = [];
  insertSorted(empty, "x");
  assert.deepEqual(empty, ["x"]);
});
