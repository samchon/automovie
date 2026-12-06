import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createFoodArchetype } from "./createFoodArchetype";

describe("createFoodArchetype", (): void => {
  test("splits the loaf into two halves meeting at its middle, holds the -X one and tears the +X one away", (): void => {
    const bread = createFoodArchetype({ kind: "bread", length: 0.3, width: 0.11, height: 0.08, mass: 0.6 });
    const half = archetypeExtent(bread, "x", ["half"]);
    const torn = archetypeExtent(bread, "x", ["torn"]);
    assert.ok(Math.abs(half.low + 0.15) <= 1e-12 && Math.abs(half.high) <= 1e-12);
    assert.ok(Math.abs(torn.low) <= 1e-12 && Math.abs(torn.high - 0.15) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(bread, "y").high - 0.08) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(bread, "z").size - 0.11) <= 1e-12);
    assert.ok(Math.abs(bread.affordance("hold").frame.translation.x + 0.075) <= 1e-12);
    const tear = bread.affordance("tear");
    assert.ok(Math.abs(tear.frame.translation.x - 0.075) <= 1e-12);
    assert.deepEqual(tear.parts, ["torn"]);
    assert.equal(tear.travel, 0.1);
    assert.ok(Math.abs(bread.affordance("bite").frame.translation.x + 0.15) <= 1e-12);
    assert.equal(bread.body?.mass, 0.6);
  });

  test("lays the drumstick's meat on the floor and grips its 30 mm bare knuckle at the +X end", (): void => {
    const drumstick = createFoodArchetype({ kind: "drumstick" });
    const x = archetypeExtent(drumstick, "x");
    const knuckle = archetypeExtent(drumstick, "x", ["knuckle"]);
    assert.ok(Math.abs(archetypeExtent(drumstick, "y").low) <= 1e-12);
    assert.ok(Math.abs(knuckle.high - x.high) <= 1e-12 && Math.abs(knuckle.size - 0.03) <= 1e-12);
    assert.ok(Math.abs(x.low + x.high) <= 1e-12, "centred on the origin");
    const grip = drumstick.affordance("grip");
    assert.ok(Math.abs(grip.frame.translation.x - (knuckle.low + knuckle.high) / 2) <= 1e-12);
    assert.equal(grip.aperture, 0.015);
    assert.ok(Math.abs(drumstick.affordance("bite").frame.translation.x - x.low) <= 1e-12);
  });

  test("stands USDA's medium apple, 3 inches across, on its base with the 15 mm stalk up", (): void => {
    const apple = createFoodArchetype({ kind: "apple", model: "medium" });
    const d: number = 3 * 0.0254;
    const flesh = archetypeExtent(apple, "y", ["flesh"]);
    assert.ok(Math.abs(flesh.low) <= 1e-12 && Math.abs(flesh.high - d) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(apple, "y").high - (d + 0.015)) <= 1e-12);
    assert.equal(apple.body?.mass, 0.182);
    assert.ok(Math.abs((apple.affordance("grip").aperture ?? 0) - d) <= 1e-12);
    const bite = apple.affordance("bite");
    assert.ok(Math.abs(bite.frame.translation.z - d / 2) <= 1e-12 && Math.abs(bite.frame.translation.y - d / 2) <= 1e-12);
  });
});
