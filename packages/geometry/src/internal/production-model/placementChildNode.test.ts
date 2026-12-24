import assert from "node:assert/strict";
import { test } from "vitest";

import { placementChildNode } from "./placementChildNode";
import { placementNodePrefix } from "./placementNodePrefix";

test("the root node and its local children preserve literal placement paths", (): void => {
  assert.equal(placementNodePrefix(""), "/");
  assert.equal(placementChildNode("bay/left", "root"), "bay/left/root");
  assert.equal(placementChildNode("bay%2Fleft", "chassis"), "bay%2Fleft/chassis");
});
