import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { BOW_MODELS } from "../../internal/stage-prop-geometry/BOW_MODELS";
import { BOW_WEIGHTS } from "../../internal/stage-prop-geometry/BOW_WEIGHTS";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCar } from "../vehicles/land/AutoMovieArchetypeCar";
import { AutoMovieArchetypeBow } from "../weapons/AutoMovieArchetypeBow";
import { AutoMovieArchetypePart } from "./AutoMovieArchetypePart";
import { AutoMovieArchetypeUnits } from "./AutoMovieArchetypeUnits";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("the mounted tyre spans the rim and both metric sidewalls", () => {
  const { INCH, MILLIMETRE } = AutoMovieArchetypeUnits;
  for (const [spec, diameter] of [
    [{ kind: "hatchback", model: "jazzElegance" }, 0.603],
    [
      {
        kind: "sedan",
        model: "corolla",
        // The author specifies a 225/45R17 tyre on this sedan.
        wheelDiameter: 17 * INCH + 2 * 225 * MILLIMETRE * 0.45,
      },
      0.6343,
    ],
  ] as const) {
    const car = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePart.model("car", AutoMovieArchetypePart.use(AutoMovieArchetypeCar.part(spec), { seed: 3 })),
      ),
    );
    const tyreParts = car.model.parts
      .filter(({ id }) => id.includes("frontLeftSpin") && id.includes("tyre"))
      .map(({ id }) => id);
    assert.ok(tyreParts.length > 0, "front-left tyre parts");
    const reader = requireArchetypeFixture(
      compiler.model.prepare(car, { tables: ["extent"], sites: [] }),
    );
    const { min, max } = requireArchetypeFixture(
      reader.read({
        type: "extent",
        parts: tyreParts,
        state: {},
        along: { x: 0, y: 1, z: 0 },
      }),
    );
    assert.ok(Math.abs(min) <= 1e-9, `min ${min}`);
    assert.ok(Math.abs(max - min - diameter) <= 1e-9, `diameter ${max - min} vs ${diameter}`);
  }
});

test("converts catalogue pound-force bow draw weights to exact SI newtons", () => {
  const expectedLbf: number = 0.45359237 * 9.80665;
  assert.ok(Math.abs(AutoMovieArchetypeUnits.POUND_FORCE - expectedLbf) <= 1e-12);
  assert.ok(Math.abs(BOW_MODELS.longbow.s1.draw - 108 * expectedLbf) <= 1e-9);
  assert.ok(Math.abs(BOW_WEIGHTS.horseBow.lb30.draw - 30 * expectedLbf) <= 1e-9);

  const fixture = openPartFixture({
    longbow: AutoMovieArchetypeBow.part({ kind: "longbow" }),
    horseBow: AutoMovieArchetypeBow.part({ kind: "horseBow" }),
  });
  try {
    assert.ok(fixture.weigh("longbow").mass > 0);
    assert.ok(fixture.weigh("horseBow").mass > 0);
  } finally {
    fixture.close();
  }
});
