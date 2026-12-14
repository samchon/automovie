import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieRigidTransform } from "@automovie/interface";


import { preparePose } from "./preparePose";

test("retains the prepared mount and applies the current track frame on every read", () => {
  const mount: IAutoMovieRigidTransform = {
    position: { x: 1, y: 2, z: 3 },
    rotation: { x: 1, y: 0, z: 0, w: 0 },
  };
  const read = preparePose(mount);
  mount.position.x = 20;
  const frame: IAutoMovieRigidTransform = {
    position: { x: 4, y: 5, z: 6 },
    rotation: { x: 0, y: 1, z: 0, w: 0 },
  };
  const after = read(frame);
  // Half-turn about Y flips the mount's X and Z. Y then X composes to a Z half-turn.
  assert.deepEqual(after.root.position, { x: 3, y: 7, z: 3 });
  assert.equal(Math.abs(after.root.rotation.z), 1);
  assert.deepEqual(after.links, {});
  assert.deepEqual(after.travels, {});
  assert.deepEqual(read({
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  }).root.position, { x: 1, y: 2, z: 3 });
  assert.deepEqual(read(frame), after);
  assert.deepEqual(preparePose()(frame), { root: frame, links: {}, travels: {} });
});
