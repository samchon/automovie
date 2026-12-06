import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createStagePercussionRifleArchetype } from "./createStagePercussionRifleArchetype";

const GUN = createStagePercussionRifleArchetype();

test("measures and weighs the Met 1974.10 rifle as read", (): void => {
  assert.deepEqual(GUN.dimensions, { length: 1.102, barrel: 0.702, mass: 3.6571 });
  assert.equal(GUN.properties.mass, 3.6571);
});

test("seats the cap on the nipple's top, a centimetre ahead of the breech", (): void => {
  const nipple = GUN.parts.find((part): boolean => part.id === "nipple");
  if (nipple?.geometry.type !== "primitive" || nipple.geometry.shape.type !== "cylinder" || nipple.transform === null) assert.fail("nipple");
  const socket = GUN.affordance("nipple").frame.translation;
  assert.ok(Math.abs(nipple.transform.translation.y + nipple.geometry.shape.height / 2 - socket.y) <= 1e-15);
  assert.ok(Math.abs(socket.z - (1.102 - 0.702 + 0.01)) <= 1e-15);
});
