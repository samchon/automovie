import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { readRunningGear } from "../../../internal/test/archetypes/readRunningGear";
import { AutoMovieArchetypeWheelchair } from "./AutoMovieArchetypeWheelchair";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

describe("AutoMovieArchetypeWheelchair", (): void => {
  test("keys the sheet's ranges by the names of its models and reports a nonpositive footrest reach", (): void => {
    for (const kind of ["selfPropelled", "transport"] as const) {
      const ranges = AutoMovieArchetypeWheelchair.RANGES[kind];
      assert.deepEqual(
        Object.keys(ranges),
        Object.keys(AutoMovieArchetypeWheelchair.MODELS[kind]),
      );
      const drop = ranges["ergo3-410-7"]!.footDrop!;
      assert.ok(Math.abs(drop.minimum - 0.385) <= 1e-12, kind);
      assert.ok(Math.abs(drop.maximum - 0.46) <= 1e-12, kind);
      const faulty = compiler.model.compile(AutoMovieArchetypeWheelchair.create({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeWheelchair.test.ts", line: 21, column: 46 },
        kind,
        model: "ergo3-410-7",
        footDrop: -1,
      }, 1));
      const faults = requireDrawnFaults(faulty, kind);
      assert.ok(
        faults.some(({ segments }) => segments.includes("footDrop")),
        kind,
      );
    }
  });

  test("reports a differential running gear on the two rear wheel spins", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeWheelchair.create({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeWheelchair.test.ts", line: 32, column: 30 },  kind: "selfPropelled" }, 1)),
    );
    const chair = publication.model;
    const sheet = readRunningGear(compiler, publication);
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

  test("its axles turn freely, except the wheels a lock can hold", (): void => {
    const free = (wheelLocks: boolean): readonly string[] =>
      requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypeWheelchair.create({ location: { file: "src/models/vehicles/land/AutoMovieArchetypeWheelchair.test.ts", line: 68, column: 32 }, kind: "selfPropelled", wheelLocks }, 1)),
      ).model.affordances.flatMap(({ id, strength }) =>
        strength?.raising.most === 0 && strength.lowering.most === 0 ? [id] : [],
      );
    const casters = ["leftCasterSpin", "rightCasterSpin"];
    assert.deepEqual(new Set(free(false)), new Set(["leftSpin", "rightSpin", ...casters]));
    assert.deepEqual(new Set(free(true)), new Set(casters));
  });
});
