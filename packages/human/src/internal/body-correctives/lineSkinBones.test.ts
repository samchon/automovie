import assert from "node:assert/strict";
import { test } from "vitest";

import { lineSkinBones } from "./lineSkinBones";

const place = (bone: string, x: number, y: number) => ({ bone, worldPosition: { x, y, z: 0 } });

test("a bone runs to every bone that rides it, its helpers carry the same, and an end bone has none", (): void => {
  const [root, hock, tail, hoof] = [place("root", 0, 2), place("hock", 0, 1), place("tail", -1, 2), place("hoof", 0, 0)];
  const lines = lineSkinBones({
    rest: [root, hock, tail, hoof],
    parents: new Map([["root", null], ["hock", "root"], ["tail", "root"], ["hoof", "hock"]]),
    helpers: new Map([["hockTwist", "hock"], ["hoofTwist", "hoof"]]),
    given: new Set(),
  });
  const shank = [{ from: hock.worldPosition, to: hoof.worldPosition }];
  assert.deepEqual(lines, [
    { joint: "root", pieces: [{ from: root.worldPosition, to: hock.worldPosition }, { from: root.worldPosition, to: tail.worldPosition }] },
    { joint: "hock", pieces: shank },
    { joint: "hockTwist", pieces: shank },
  ]);
});

test("a bone whose skin moves by a law of its own ends no piece", (): void => {
  assert.deepEqual(lineSkinBones({
    rest: [place("head", 0, 1), place("jaw", 0, 0.9)],
    parents: new Map([["head", null], ["jaw", "head"]]),
    helpers: new Map(),
    given: new Set(["jaw"]),
  }), []);
});
