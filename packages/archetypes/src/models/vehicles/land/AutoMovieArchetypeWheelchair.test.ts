import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeWheelchair } from "./AutoMovieArchetypeWheelchair";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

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
      const refused = compiler.model.compile(AutoMovieArchetypeWheelchair.create({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeWheelchair.test.ts", line: 21, column: 46 },
        kind,
        model: "ergo3-410-7",
        footDrop: -1,
      }, 1));
      assert.ok(!refused.success, kind);
    }
  });

  test("reports a differential running gear on the two rear wheel spins", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeWheelchair.create({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeWheelchair.test.ts", line: 32, column: 30 },  kind: "selfPropelled" }, 1)),
    );
    const chair = publication.model;
    const sheet = requireArchetypeFixture(
      compiler.model.product(publication, { type: "runningGear" }),
    );
    const radius: number = chair.dimensions.wheelDiameter! / 2;
    assert.equal(sheet.type, "differential");
    assert.ok(
      Math.abs(
        sheet.rear +
          chair.affordances.find(({ id }) => id === "leftSpin")!.frame
            .translation.z,
      ) <= 1e-12,
    );
    assert.deepEqual(sheet.wheels, [
      { spin: "leftSpin", radius },
      { spin: "rightSpin", radius },
    ]);
    assert.ok(chair.affordances.some(({ id }) => id === "leftRim"));
    const rim = chair.affordances.find(({ id }) => id === "leftRim");
    assert.equal(rim?.radius, 0.26);
    const transport = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeWheelchair.create({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeWheelchair.test.ts", line: 49, column: 30 },  kind: "transport" }, 1)),
    ).model;
    assert.ok(!transport.affordances.some(({ id }) => id === "leftRim"));
  });
});
