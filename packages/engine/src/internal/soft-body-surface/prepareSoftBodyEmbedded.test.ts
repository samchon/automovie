import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSoftBodyEmbedded } from "./prepareSoftBodyEmbedded";

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

test("embeds a point strictly below a plane, its normal unnormalized", () => {
  const below = prepareSoftBodyEmbedded({
    kind: "plane",
    id: "floor",
    normal: { x: 0, y: 2, z: 0 },
    offset: 1,
  });
  assert.deepEqual([at(0, 0.4, 0), at(5, 1, 5), at(0, 2, 0)].map(below), [
    true,
    false,
    false,
  ]);
});

test("embeds no point in a plane without a normal", () => {
  const none = prepareSoftBodyEmbedded({
    kind: "plane",
    id: "floor",
    normal: { x: 0, y: 0, z: 0 },
    offset: 1,
  });
  assert.equal(none(at(0, -9, 0)), false);
});

test("embeds a point strictly inside a sphere or a box", () => {
  const ball = prepareSoftBodyEmbedded({
    kind: "sphere",
    id: "ball",
    center: { x: 1, y: 0, z: 0 },
    radius: 1,
  });
  assert.deepEqual([at(1.5, 0, 0), at(2, 0, 0)].map(ball), [true, false]);
  const crate = prepareSoftBodyEmbedded({
    kind: "box",
    id: "crate",
    min: { x: 0, y: 0, z: 0 },
    max: { x: 2, y: 2, z: 2 },
  });
  assert.deepEqual([at(1, 1, 1), at(0, 1, 1), at(1, 1, 2)].map(crate), [
    true,
    false,
    false,
  ]);
});

test("embeds no point in an actor-local body capsule", () => {
  const capsule = prepareSoftBodyEmbedded({
    kind: "body-capsule",
    id: "arm",
    actor: "hero",
    capsule: { from: "leftUpperArm", to: "leftLowerArm", radius: 5 },
  });
  assert.equal(capsule(at(0, 0, 0)), false);
});
