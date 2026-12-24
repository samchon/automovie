import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { PRAM_INPUTS } from "../../../executable/cases/internal/PRAM_INPUTS";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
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
          location: { file: "src/models/vehicles/land/AutoMovieArchetypePram.test.ts", line: 20, column: 30 },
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
});
