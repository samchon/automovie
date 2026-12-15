import assert from "node:assert/strict";
import { test } from "vitest";
import { createStagePercussionRifleArchetype } from "./createStagePercussionRifleArchetype";

const GUN = createStagePercussionRifleArchetype();

test("seats the cap on the nipple's top, a centimetre ahead of the breech", (): void => {
  const nipple = GUN.parts.find((part): boolean => part.id === "nipple");
  if (nipple?.geometry.type !== "primitive" || nipple.geometry.shape.type !== "cylinder" || nipple.transform === null) assert.fail("nipple");
  const socket = GUN.affordance("nipple").frame.translation;
  assert.ok(Math.abs(nipple.transform.translation.y + nipple.geometry.shape.height / 2 - socket.y) <= 1e-15);
  assert.ok(Math.abs(socket.z - (1.102 - 0.702 + 0.01)) <= 1e-15);
});
