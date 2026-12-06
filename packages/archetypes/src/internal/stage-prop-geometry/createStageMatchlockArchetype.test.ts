import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createStageMatchlockArchetype } from "./createStageMatchlockArchetype";

const GUN = createStageMatchlockArchetype();

test("measures and weighs the DIA 53.220 matchlock as read and estimated", (): void => {
  assert.deepEqual(GUN.dimensions, { length: 1.14, barrel: 0.811, mass: 4.5 });
  assert.equal(GUN.properties.mass, 4.5);
});

test("holds the match's burning end over the pan's footprint, above its socket", (): void => {
  const pan = GUN.parts.find((part): boolean => part.id === "pan");
  if (pan?.geometry.type !== "primitive" || pan.geometry.shape.type !== "box" || pan.transform === null) assert.fail("pan");
  const end = GUN.affordance("match").frame.translation;
  assert.ok(Math.abs(end.x - pan.transform.translation.x) <= pan.geometry.shape.width / 2);
  assert.ok(Math.abs(end.z - pan.transform.translation.z) <= pan.geometry.shape.depth / 2);
  assert.ok(end.y > GUN.affordance("pan").frame.translation.y);
  assert.ok(Math.abs(GUN.affordance("pan").frame.translation.z - end.z) <= 1e-15);
});
