import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { beltMovingWalkwayArchetype } from "./beltMovingWalkwayArchetype";
import { MOVING_WALKWAY_PLATE } from "./MOVING_WALKWAY_PLATE";

describe("beltMovingWalkwayArchetype", (): void => {
  const belt = beltMovingWalkwayArchetype({ dimensions: { length: 12, width: 1 } });

  test("takes the walkway's band size and 40 kg a metre of band", (): void => {
    assert.equal(belt.dimensions.length, 12);
    assert.equal(belt.dimensions.width, 1);
    assert.equal(belt.dimensions.mass, 480);
  });

  test("lays its band surface at the walkway's band point, the pallets just below it", (): void => {
    const band = belt.affordance("band");
    assert.equal(band.kind, "surface");
    assert.deepEqual(band.frame.translation, { x: 0, y: 0, z: 6 });
    assert.equal(band.width, 1);
    assert.equal(band.depth, 12);
    const shape = belt.shapes().find((candidate) => candidate.id === "band");
    assert.ok(shape !== undefined && shape.kind === "box");
    assert.deepEqual(shape.halfExtents, { x: 0.5, y: MOVING_WALKWAY_PLATE / 2, z: 6 });
    assert.equal(shape.transform.position.y + shape.halfExtents.y, 0);
  });
});
