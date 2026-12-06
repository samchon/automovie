import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareNormals } from "./prepareNormals";

const along = { x: 1, y: 0, z: 0 };
const up = { x: 0, y: 1, z: 0 };

test("gives the two bounding planes' normals, each perpendicular to the hip turned by the bound", () => {
  const bound = 20;
  const hip = { x: 0, y: 1, z: 0 };
  const normals = prepareNormals(bound, up)(hip, along);
  assert.equal(normals.length, 2);
  for (const [k, n] of normals.entries()) {
    const sign = k === 0 ? 1 : -1;
    const turned = { x: -Math.sin((sign * bound * Math.PI) / 180), y: Math.cos((sign * bound * Math.PI) / 180), z: 0 };
    assert.ok(Math.abs(AutoMovieEngineVector3.dot(n, turned)) < 1e-12, `${k}`);
    assert.ok(Math.abs(AutoMovieEngineVector3.length(n) - 1) < 1e-12);
    assert.equal(n.z, 0);
  }
});

test("gives no plane for a hip with no extent in the turning plane", () => {
  assert.deepEqual(prepareNormals(20, up)({ x: 0, y: 0, z: 3 }, along), []);
});
