import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { CAR_INPUTS } from "../../executable/cases/internal/CAR_INPUTS";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeCar } from "../vehicles/land/AutoMovieArchetypeCar";
import { AutoMovieArchetypeBow } from "../weapons/AutoMovieArchetypeBow";
import { AutoMovieArchetypeUnits } from "./AutoMovieArchetypeUnits";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("the mounted tyre spans the rim and both metric sidewalls", () => {
  const { INCH, MILLIMETRE } = AutoMovieArchetypeUnits;
  for (const [spec, diameter] of [
    [{ ...CAR_INPUTS.hatchback, kind: "hatchback", model: "jazzElegance" }, 0.603],
    [{
      ...CAR_INPUTS.sedan,
      kind: "sedan",
      model: "corolla",
      // The author specifies a 225/45R17 tyre on this sedan.
      wheelDiameter: 17 * INCH + 2 * 225 * MILLIMETRE * 0.45,
    }, 0.6343],
  ] as const) {
    const car = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeCar.create({
        ...spec,
        location: { file: "src/models/core/AutoMovieArchetypeUnits.test.ts", line: 26, column: 7 },
      }, 3),
    ));
    assert.ok(Math.abs(car.model.dimensions.wheelDiameter! - diameter) <= 1e-9);
    const reader = requireArchetypeFixture(
      compiler.model.prepare(car, { tables: ["extent"], sites: [] }),
    );
    const { min, max } = requireArchetypeFixture(reader.read({
      type: "extent",
      parts: ["wheel-front-left"],
      state: {},
      along: { x: 0, y: 1, z: 0 },
    }));
    assert.ok(Math.abs(min) <= 1e-9);
    assert.ok(Math.abs(max - min - diameter) <= 1e-9);
  }
});

test("converts catalogue pound-force bow draw weights to exact SI newtons", () => {
  const expectedLbf: number = 0.45359237 * 9.80665;
  assert.ok(Math.abs(AutoMovieArchetypeUnits.POUND_FORCE - expectedLbf) <= 1e-12);

  const longbow = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeBow.create(
        {
          location: { file: "src/models/core/AutoMovieArchetypeUnits.test.ts", line: 49, column: 7 },
          kind: "longbow",
          model: "s1",
          nockHeight: 0.012,
        },
        1,
      ),
    ),
  );
  assert.ok(Math.abs(longbow.model.dimensions.draw! - 108 * expectedLbf) <= 1e-9);

  const horseBow = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeBow.create(
        {
          location: { file: "src/models/core/AutoMovieArchetypeUnits.test.ts", line: 63, column: 7 },
          kind: "horseBow",
          model: "warrior",
          weight: "lb30",
          depth: 0.028,
          nockHeight: 0.012,
          riserLength: 0.3,
        },
        1,
      ),
    ),
  );
  assert.ok(Math.abs(horseBow.model.dimensions.draw! - 30 * expectedLbf) <= 1e-9);
});
