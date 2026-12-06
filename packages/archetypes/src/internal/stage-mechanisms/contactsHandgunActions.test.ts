import { assert, test } from "../../../../../test/src/support/unit";
import { createHandgunArchetype } from "./createHandgunArchetype";

const FRAMES = ["fullSize", "compact", "revolver", "flintlock"] as const;

test("sets the front sight a sight radius ahead of the rear, on one sight line", (): void => {
  for (const frame of FRAMES)
    for (const seed of [1, 2]) {
      const gun = createHandgunArchetype({ frame }, seed);
      const radius = gun.dimensions.sightRadius;
      assert.ok(radius !== undefined && radius > 0, frame);
      const rear = gun.affordance("sight").frame.translation;
      const front = gun.affordance("frontSight").frame.translation;
      assert.ok(Math.abs(front.z - rear.z - radius) <= 1e-12, `${frame} ${seed}`);
      assert.equal(front.y, rear.y, frame);
      assert.equal(front.x, 0);
      // The muzzle points along +Z below the sight line.
      const muzzle = gun.affordance("muzzle").frame.translation;
      assert.ok(muzzle.y < rear.y, frame);
      assert.ok(muzzle.z >= front.z - 1e-12, frame);
    }
});

test("sizes the grip by the drawn grip depth and reaches the trigger at the drawn reach", (): void => {
  for (const frame of FRAMES) {
    const gun = createHandgunArchetype({ frame }, 3);
    const { gripDepth, triggerReach, triggerTravel } = gun.dimensions;
    assert.ok(gripDepth !== undefined && triggerReach !== undefined && triggerTravel !== undefined, frame);
    const grip = gun.affordance("grip");
    assert.equal(grip.aperture, gripDepth);
    assert.equal(grip.frame.translation.z, gripDepth / 2);
    assert.ok(grip.length !== undefined && Math.abs(grip.frame.translation.y - grip.length / 2) <= 1e-15, frame);
    const trigger = gun.affordance("trigger");
    assert.equal(trigger.frame.translation.z, triggerReach);
    assert.equal(trigger.travel, triggerTravel);
  }
});
