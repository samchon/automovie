import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boxLiftShaftParts } from "./boxLiftShaftParts";

test("makes an unrotated unit-scale box of the given sides centred at the given point", (): void => {
  const part = boxLiftShaftParts("shaft/back", "steel", 1.8, 3.2, 0.2, { x: 0, y: 1.6, z: -1 });
  assert.equal(part.id, "shaft/back");
  assert.equal(part.material, "steel");
  assert.deepEqual(part.geometry, { type: "primitive", shape: { type: "box", width: 1.8, height: 3.2, depth: 0.2 } });
  assert.deepEqual(part.transform?.translation, { x: 0, y: 1.6, z: -1 });
  assert.deepEqual(part.transform?.rotation, { x: 0, y: 0, z: 0, w: 1 });
  assert.deepEqual(part.transform?.scale, { x: 1, y: 1, z: 1 });
});

test("keeps a part without a material", (): void => {
  assert.equal(boxLiftShaftParts("gap", null, 1, 1, 1, { x: 0, y: 0, z: 0 }).material, null);
});
