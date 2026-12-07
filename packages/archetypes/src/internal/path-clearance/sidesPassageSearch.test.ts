import assert from "node:assert/strict";
import { test } from "vitest";
import { sidesPassageSearch } from "./sidesPassageSearch";

const point = { x: 0, y: 0, z: 0 };

test("counts one edge for a point or a segment and one per vertex for a polygon", (): void => {
  assert.equal(sidesPassageSearch([point]), 1);
  assert.equal(sidesPassageSearch([point, point]), 1);
  assert.equal(sidesPassageSearch([point, point, point]), 3);
  assert.equal(sidesPassageSearch(Array.from({ length: 7 }, () => point)), 7);
});
