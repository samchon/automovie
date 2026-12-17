import assert from "node:assert/strict";
import { test } from "vitest";

import { pairedHumanBindChains } from "../capsule-bind/pairedHumanBindChains";
import { readHumanDistalBindPath } from "../capsule-bind/readHumanDistalBindPath";
import { prepareHumanPathJoints } from "./prepareHumanPathJoints";

test("a shifted path enters at its anchor and follows articulated origins in traversal order", (): void => {
  const pivots = prepareHumanPathJoints({
    entry: { frame: "base", local: [2, -1, 3] },
    bend: { frame: "base", local: [6, 1, 3] },
    joint: { frame: "first", local: [0, 0, 0] },
    rigid: { frame: "fixed", local: [0, 0, 0] },
    next: { frame: "second", local: [0, 0, 0] },
    tip: { frame: "second", local: [0, 2, 0] },
  }, { entry: "first", bend: "first" }, ["first", "second"]);
  const forward: string[] = pivots(["entry", "bend", "rigid", "next", "tip"]);
  assert.deepEqual(forward, ["joint", "next"]);
  assert.deepEqual(pivots(["tip", "next", "rigid", "bend", "entry"]), [...forward].reverse());
  // A cutter attached to a single joint has no measurable bone segment.
  assert.deepEqual(pivots(["entry", "bend"]), []);
  const [stored, twin] = pairedHumanBindChains(forward);
  assert.deepEqual(twin, ["joint'", "next'"]);
  stored.pop();
  assert.deepEqual(forward, ["joint", "next"]);
});

test("an absent pivot cannot silently shorten a bind chain", (): void => {
  const pivots = prepareHumanPathJoints({
    surface: { frame: "base", local: [1, 2, 3] },
  }, { surface: "hinge" }, ["hinge"]);
  assert.throws(() => pivots(["surface"]), /Missing joint datum/u);
  assert.throws(() => pivots(["absent"]), /Unknown path datum/u);
});

test("a distal capsule starts on the terminal joint and must span a landmark", (): void => {
  const path: string[] = ["a", "b", "c", "d"];
  assert.deepEqual(readHumanDistalBindPath(path, ["a", "b"]), ["b", "c", "d"]);
  for (const chain of [[], ["a", "absent"], ["a", "d"]])
    assert.throws(() => readHumanDistalBindPath(path, chain), /Missing distal span/u);
});
