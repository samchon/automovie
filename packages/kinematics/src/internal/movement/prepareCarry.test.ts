import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareCarry } from "./prepareCarry";

test("loads read the holder at two cues and only while carried", () => {
  const calls: number[] = [];
  const initial = { position: { x: 2, y: 1, z: 0 }, rotation: Q.identity() };
  const read = prepareCarry((time) => {
    calls.push(time);
    return { position: { x: time, y: 0, z: 0 }, rotation: Q.identity() };
  }, initial, 1, 3);
  assert.ok(read);
  for (let i = 0; i < 100; ++i) {
    assert.deepEqual(read(1 - i), initial);
    assert.equal(read(3 + i).position.x, 4);
  }
  assert.deepEqual(calls, [1, 3]);
  read(3).position.x = 10;
  assert.equal(read(4).position.x, 4);
  assert.equal(read(2).position.x, 3);
  assert.deepEqual(calls, [1, 3, 2]);
  assert.equal(prepareCarry(() => initial, initial, 2, 1), null);
  assert.equal(prepareCarry(() => null, initial, 1, 2), null);
});
