import { assert, test } from "../../../../../test/src/support/unit";
import { createHandgunArchetype } from "./createHandgunArchetype";

test("puts each frame's trigger face at its read reach from the backstrap, 20 mm under the grip's top", (): void => {
  // GLOCK's 70 mm trigger distance; Gun Tests' 2.8 in trigger span on the Single Action Army.
  for (const [frame, model, reach] of [
    ["fullSize", "g17", 0.07],
    ["compact", "g19", 0.07],
    ["revolver", "saa75", 2.8 * 0.0254],
  ] as const) {
    const gun = createHandgunArchetype({ frame, model } as never);
    const trigger = gun.shapes().find((shape) => shape.id === "trigger");
    assert.ok(trigger?.kind === "box", frame);
    assert.deepEqual(trigger.halfExtents, { x: 0.004, y: 0.01, z: 0.003 }, frame);
    assert.ok(Math.abs(trigger.transform.position.z + trigger.halfExtents.z - reach) <= 1e-12, frame);
    const face = gun.affordance("trigger").frame.translation;
    assert.ok(Math.abs(face.z - reach) <= 1e-12 && face.y === trigger.transform.position.y, frame);
  }
});
