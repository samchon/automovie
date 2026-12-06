import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { liftElement } from "./liftElement";

test("places an unrotated unit-scale element at the given position in its parent", (): void => {
  const element = liftElement("lift/car", "lift car", "lift", "lift/hoistway", { x: 0, y: 3.5, z: 0 }, "lift/car");
  assert.equal(element.id, "lift/car");
  assert.equal(element.kind, "lift car");
  assert.equal(element.parent, "lift");
  assert.equal(element.space, "lift/hoistway");
  assert.equal(element.model, "lift/car");
  assert.deepEqual(element.transform, {
    translation: { x: 0, y: 3.5, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  });
});

test("keeps a grouping element without a model", (): void => {
  assert.equal(liftElement("lift/stops", "group", "lift", "lift", { x: 0, y: 0, z: 0 }, null).model, null);
});
