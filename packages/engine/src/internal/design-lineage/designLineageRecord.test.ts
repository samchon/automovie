
import assert from "node:assert/strict";
import { test } from "vitest";
import { designLineageRecord } from "./designLineageRecord";

void test("length-prefixes each field so separators inside fields stay unambiguous", (): void => {
  assert.equal(designLineageRecord("ab", "c|d"), "2:ab|3:c|d");
  assert.notEqual(designLineageRecord("a|1:b"), designLineageRecord("a", "b"));
  assert.equal(designLineageRecord(), "");
  assert.equal(designLineageRecord(""), "0:");
});
