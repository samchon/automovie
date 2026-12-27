import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHorse } from "../../models/animals/equid/AutoMovieArchetypeHorse";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const side = EQUID_INPUTS.equipment.sidesaddle;

// The girth, not the seed, sets how wide the barrel is that the leathers hang on.
for (const [barrel, wearer] of [["narrow", EQUID_INPUTS.pony], ["wide", EQUID_INPUTS.horse]] as const)
  test(`hangs both leathers on the near side of a side-saddled equid with a ${barrel} barrel`, () => {
    const horse = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeHorse.create({ ...wearer, tack: side }, 1),
    ));
    const features = requireArchetypeFixture(compiler.model.product(horse, { type: "features" }));
    for (const leather of ["leather-left-fore", "leather-left-aft"]) {
      const bars = features.filter(({ source }) => source.path[0] === leather);
      assert.equal(bars.length, side.sideSaddle.segments, leather);
      assert.equal(bars.at(-1)!.source.feature, side.sideSaddle.segments - 1);
      for (const { frame } of bars) assert.ok(frame.translation.x > 0, leather);
    }
  });
