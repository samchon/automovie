import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerRequest,
  IAutoMovieMotionMovementRigid,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionRigidBreak,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindRigid } from "./bindRigid";

function unexpected(): never {
  throw new Error("An unrigged body needs no external products.");
}

const request: IAutoMovieCompilerRequest = {
  get model(): never { return unexpected(); },
  get motion(): never { return unexpected(); },
  get environment(): never { return unexpected(); },
  with: unexpected, run: unexpected,
};
const occurrence: IAutoMovieMotionOccurrence = { root: "break", path: ["fall"], iterations: [] };
const plane = { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } };
const fracture: IAutoMovieMotionRigidBreak = {
  source: {
    type: "rigid", planes: [plane], end: 5,
    bodies: [{
      start: 1, shape: { type: "upright" },
      from: { position: { x: 0, y: 9.80665 / 2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }],
  },
  time: "landing",
  corners: [-1, 1].flatMap((x) => [0, 1].flatMap((y) => [-1, 1].map((z) => ({ x, y, z })))),
  sites: [-0.5, 0.5].map((x) => ({ x, y: 0.5, z: 0 })),
  velocities: [{ x: -2, z: 0 }, { x: 1, z: 0 }],
};
const movement: IAutoMovieMotionMovementRigid = {
  type: "rigid", bodies: [], breaks: fracture, planes: [{ ...plane, friction: 1 / 9.80665 }], end: 5,
};

test("a landing cue splits the last body and preserves the world directions and site order", () => {
  const result = bindRigid(request, occurrence, movement).value;
  assert.ok(result.success);
  const [whole, left, right] = result.value.bodies;
  assert.ok(whole && left && right);
  assert.equal(left.piece?.site, 0);
  assert.equal(right.piece?.site, 1);
  assert.ok(nclose(left.start, 2, 1e-12));
  assert.ok(nclose(whole.pose(left.start).root.position.y, 0, 1e-12));
  assert.ok(nclose(left.pose(10).root.position.x, -2, 1e-12));
  assert.ok(nclose(right.pose(10).root.position.x, 0.5, 1e-12));
  assert.ok(nclose(left.pose(3).root.position.x, -1.5, 1e-12));
  assert.ok(nclose(right.instants.find(({ name }) => name === "rest")!.time, 3, 1e-12));
});

test("a missing cue or velocity cannot silently release a subset of pieces", () => {
  for (const edits of [{ time: "missing" }, { velocities: [] }]) {
    const result = bindRigid(request, occurrence, { ...movement, breaks: { ...fracture, ...edits } }).value;
    assert.ok(!result.success && result.value === null);
  }
});
