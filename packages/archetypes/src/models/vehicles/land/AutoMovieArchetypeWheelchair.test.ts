import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeWheelchair } from "./AutoMovieArchetypeWheelchair";

describe("AutoMovieArchetypeWheelchair", (): void => {
  test("states the sheet ranges of a model and refuses a nonpositive range value", (): void => {
    for (const kind of ["selfPropelled", "transport"] as const) {
      const ranges = AutoMovieArchetypeWheelchair.ranges(
        kind,
        "ergo3-410-7",
      );
      assert.ok(ranges.footDrop !== undefined, kind);
      assert.ok(ranges.footDrop.maximum > 0, kind);
      assert.ok(ranges.footDrop.minimum <= ranges.footDrop.maximum, kind);
      const refused = AutoMovieArchetypeWheelchair.create({
        kind,
        model: "ergo3-410-7",
        footDrop: -1,
      });
      assert.ok(!refused.success, kind);
    }
  });

  test("reports a differential running gear on the two rear wheel spins", (): void => {
    const chair = requireArchetypeFixture(
      AutoMovieArchetypeWheelchair.create({ kind: "selfPropelled" }, 1),
    );
    const sheet = AutoMovieArchetypeWheelchair.vehicle(chair);
    const radius: number = chair.dimensions.wheelDiameter! / 2;
    assert.equal(sheet.type, "differential");
    assert.equal(sheet.rear, -chair.affordance("leftSpin").frame.translation.z);
    assert.deepEqual(sheet.wheels, [
      { spin: "leftSpin", radius },
      { spin: "rightSpin", radius },
    ]);
    assert.ok(chair.affordances.some(({ id }) => id === "leftRim"));
    const transport = requireArchetypeFixture(
      AutoMovieArchetypeWheelchair.create({ kind: "transport" }, 1),
    );
    assert.ok(!transport.affordances.some(({ id }) => id === "leftRim"));
  });
});
