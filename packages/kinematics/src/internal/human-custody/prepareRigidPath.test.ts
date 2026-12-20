import { nclose, qclose } from "@automovie/config";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareRigidPath } from "./prepareRigidPath";

test("rigid keys share progress through a half turn and a later translation", () => {
  const start: Frame = {
    position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const turn: Frame = {
    position: { x: 2, y: 1, z: 0 }, rotation: { x: 0, y: 1, z: 0, w: 0 },
  };
  const path = prepareRigidPath([
    { time: 1, pose: start }, { time: 3, pose: turn },
    { time: 4, pose: { ...turn, position: { x: 2, y: 1, z: 1 } } },
  ]);
  assert.ok(path);
  assert.ok(nclose(path(5).position.z, 1, 1e-12));
  assert.ok(nclose(path(3.25).position.z, 53 / 512, 1e-12));
  assert.ok(nclose(path(0).position.x, 0, 1e-12));
  assert.ok(nclose(path(2).position.x, 1, 1e-12));
  assert.ok(qclose(path(2).rotation, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, 1e-12));
  assert.ok(nclose(path(3).position.z, 0, 1e-12));
  assert.equal(prepareRigidPath([{ time: 1, pose: start }, { time: 1, pose: turn }]), null);
});
