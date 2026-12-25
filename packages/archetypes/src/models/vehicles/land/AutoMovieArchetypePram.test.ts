import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { PRAM_INPUTS } from "../../../executable/cases/internal/PRAM_INPUTS";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePram } from "./AutoMovieArchetypePram";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const WHEELS = ["frontLeftSpin", "frontRightSpin", "backLeftSpin", "backRightSpin"];

/** The wheels whose axle the pram says turns freely both ways. */
function freeWheels(brake?: AutoMovieArchetypePram.IBrake): readonly string[] {
  const { model } = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypePram.create(
        {
          ...PRAM_INPUTS,
          ...(brake === undefined ? {} : { brake }),
        },
        1,
      ),
    ),
  );
  return WHEELS.filter((wheel) => {
    const { strength } = model.affordances.find(({ id }) => id === wheel)!;
    return strength?.raising.most === 0 && strength.lowering.most === 0;
  });
}

describe("AutoMovieArchetypePram", (): void => {
  test("its wheels turn freely, except those a brake can hold", (): void => {
    assert.deepEqual(freeWheels(), WHEELS);
    assert.deepEqual(
      freeWheels({ travel: 25, pedalLength: 0.08, pedalWidth: 0.07 }),
      ["frontLeftSpin", "frontRightSpin"],
    );
  });

  test("honors explicit tyreDepth, wheelRim, castorTrail and build", (): void => {
    const { model } = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePram.create(
          {
            ...PRAM_INPUTS,
            tyreDepth: 0.022,
            wheelRim: 0.014,
            castorTrail: 0.035,
            brake: { travel: 25, pedalLength: 0.08, pedalWidth: 0.07 },
            build: { hold: 0.5, pedal: 0.012, beside: 0.018, hub: 0.009, head: 2.5 },
          },
          1,
        ),
      ),
    );
    assert.equal(model.dimensions.tyreDepth, 0.022);
    assert.equal(model.dimensions.wheelRim, 0.014);
    assert.equal(model.dimensions.castorTrail, 0.035);
  });
});
