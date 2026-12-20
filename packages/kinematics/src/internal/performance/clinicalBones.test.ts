import { AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { clinicalBones } from "./clinicalBones";

test("clinical placement reflection preserves relative rotation and the hallux anchor", () => {
  const position = { x: 1, y: 2, z: 3 };
  const rotation = { x: 1, y: 0, z: 0, w: 0 };
  const result = clinicalBones({ id: "rig", bones: [
    { bone: "leftFoot", parent: null, rest: Transform.identity(), constraint: null },
    { bone: "leftToes", parent: "leftFoot", rest: Transform.identity(), constraint: null },
  ] }, { clamped: [], posed: [
    { bone: "leftFoot", position, rotation }, { bone: "leftHalluxProximal", position, rotation },
  ] });
  assert.deepEqual(result[0]?.worldPosition, { x: 3, y: 2, z: 1 });
  assert.equal(result[0]?.worldRotation.z, -1);
  assert.equal(result[1]?.localRotation.w, 1);
});
