import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildingHorizontalPlate } from "./buildingHorizontalPlate";

test("raises the plate to the given height with unit scale", (): void => {
  const plate = buildingHorizontalPlate(2.4);
  assert.deepEqual(plate.translation, { x: 0, y: 2.4, z: 0 });
  assert.deepEqual(plate.scale, { x: 1, y: 1, z: 1 });
});

test("turns planar +Y to building +Z and planar +Z to building -Y", (): void => {
  const plate = buildingHorizontalPlate(0);
  const y = AutoMovieEngineQuaternion.rotateVector(plate.rotation, { x: 0, y: 1, z: 0 });
  const z = AutoMovieEngineQuaternion.rotateVector(plate.rotation, { x: 0, y: 0, z: 1 });
  const x = AutoMovieEngineQuaternion.rotateVector(plate.rotation, { x: 1, y: 0, z: 0 });
  assert.ok(nclose(y.x, 0, 1e-12) && nclose(y.y, 0, 1e-12) && nclose(y.z, 1, 1e-12), JSON.stringify(y));
  assert.ok(nclose(z.x, 0, 1e-12) && nclose(z.y, -1, 1e-12) && nclose(z.z, 0, 1e-12), JSON.stringify(z));
  assert.ok(nclose(x.x, 1, 1e-12) && nclose(x.y, 0, 1e-12) && nclose(x.z, 0, 1e-12), JSON.stringify(x));
});
