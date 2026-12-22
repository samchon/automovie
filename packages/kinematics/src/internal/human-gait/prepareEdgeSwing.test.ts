import { nclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { placeLevel } from "./placeLevel";
import { prepareEdgeSwing } from "./prepareEdgeSwing";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const foot = { heel: { x: 0, y: 0, z: -0.1 }, toe: { x: 0, y: 0, z: 0.14 } };

function swing(edges: readonly IAutoMovieVector3[], to: IAutoMovieVector3 = { x: 0, y: 0, z: 1 }): ReturnType<typeof prepareEdgeSwing> {
  return prepareEdgeSwing({ foot, from: placeLevel(ORIGIN, 0, ORIGIN), to: placeLevel(to, 0, ORIGIN), edges });
}

test("a sole is as high as an edge from when its toe comes to it until its heel has passed", () => {
  const path = swing([{ x: 0, y: 0.3, z: 0.5 }]);
  assert.ok(path);
  let last: number = 0, highest: number = 0;
  for (let k: number = 0; k <= 1000; ++k) {
    const { move, height, opened, closed } = path.read(k / 1000);
    if (move + 0.14 > 0.5 + 1e-9 && move - 0.1 < 0.5 - 1e-9) assert.ok(height >= 0.3 - 1e-9, `${height} at ${move}`);
    // It goes forward only after it has risen, and never back.
    if (move > 1e-9) assert.ok(nclose(opened, 1, 1e-9));
    if (closed > 0) assert.ok(nclose(move, 1, 1e-9));
    assert.ok(move >= last - 1e-12);
    last = move;
    highest = Math.max(highest, height);
  }
  assert.ok(nclose(highest, 0.3, 1e-9));
  const start = path.read(0), end = path.read(1);
  assert.ok(nclose(start.move, 0, 1e-12) && nclose(start.height, 0, 1e-12));
  assert.ok(nclose(end.move, 1, 1e-12) && nclose(end.height, 0, 1e-12) && nclose(end.closed, 1, 1e-12));
  assert.ok(path.keys.every((key: number, k: number): boolean => key > (path.keys[k - 1] ?? 0) && key < 1));
});

test("a way that crosses no edge has no height of its own", () => {
  // Behind the heel, past the toes, and a step on the spot.
  assert.equal(swing([{ x: 0, y: 0.3, z: -0.2 }]), undefined);
  assert.equal(swing([{ x: 0, y: 0.3, z: 1.2 }]), undefined);
  assert.equal(swing([{ x: 0, y: 0.3, z: 0 }], ORIGIN), undefined);
  assert.equal(swing([]), undefined);
});
