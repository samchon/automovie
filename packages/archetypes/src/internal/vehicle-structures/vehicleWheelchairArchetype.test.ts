import { AutoMovieArchetypeWheelchair } from "../../vehicles/AutoMovieArchetypeWheelchair";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vehicleWheelchairArchetype } from "./vehicleWheelchairArchetype";

describe("vehicleWheelchairArchetype", (): void => {
  const chair = AutoMovieArchetypeWheelchair.create();
  const sheet = vehicleWheelchairArchetype(chair);

  test("drives differentially on its two rear wheels at half their diameter", (): void => {
    assert.equal(sheet.type, "differential");
    assert.deepEqual(sheet.wheels, [
      { spin: "leftSpin", radius: chair.dimensions.wheelDiameter! / 2 },
      { spin: "rightSpin", radius: chair.dimensions.wheelDiameter! / 2 },
    ]);
  });

  test("puts its root on the rear axle's line", (): void => {
    // Compared by value: an axle under the origin gives a root of zero, not -0.
    assert.ok(sheet.rear + chair.affordance("leftSpin").frame.translation.z === 0);
    assert.ok(sheet.rear + chair.affordance("rightSpin").frame.translation.z === 0);
    assert.ok(!Object.is(sheet.rear, -0));
  });
});
