import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IModelRestPart } from "./IModelRestPart";
import { modelRestFaces } from "./modelRestFaces";
import { modelRestPartsExtent } from "./modelRestPartsExtent";

/** An authored upward triangle on the unit XZ shelf. */
const shelf: IModelRestPart = {
  points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }],
  indices: null, mirrored: false,
};

/** A mirrored placement that raises the rest plane two metres. */
const reflected: readonly number[] = [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 2, 0, 1];

void test("keeps the outward support direction when staged scale mirrors a part", () => {
  const top = modelRestFaces([shelf], reflected, 1e-6);
  const underside = modelRestFaces([{ ...shelf, indices: [0, 2, 1] }], reflected, 1e-6);
  assert.equal(top.upward.length, 1);
  assert.equal(top.downward.length, 0);
  assert.equal(underside.upward.length, 0);
  assert.equal(underside.downward.length, 1);
  for (const face of [top.upward[0]!, underside.downward[0]!]) {
    const height = face.height.height;
    if (height?.kind !== "plane") throw Error("Expected planar height");
    assert.equal(height.originHeight, 2);
    assert.equal(Math.abs(height.slopeX) + Math.abs(height.slopeZ), 0);
  }
});

void test("shares a coplanar footprint only within the same authored part", () => {
  const second: IAutoMovieVector3[] = shelf.points.map((point) => ({ ...point, x: point.x + 2 }));
  const merged = modelRestFaces([{ ...shelf, points: [...shelf.points, ...second] }], reflected, 1e-6);
  const separate = modelRestFaces([shelf, { ...shelf, points: second }], reflected, 1e-6);
  assert.equal(merged.upward.length, 1);
  assert.equal(separate.upward.length, 2);
  assert.equal(merged.downward.length + separate.downward.length, 0);
  assert.deepEqual(modelRestPartsExtent([shelf, { ...shelf, points: second }]), {
    min: { x: 0, y: 0, z: 0 }, max: { x: 3, y: 0, z: 1 },
  });
  assert.equal(modelRestPartsExtent([]), null);
});
