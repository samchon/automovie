import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const side = EQUID_INPUTS.equipment.sidesaddle;

// Exercise the narrower barrel directly. Replaying a seed no longer draws a different girth.
for (const seed of [0, 1, 2, 3, 4, 5, 7, 77])
  test(`hangs both leathers on a narrow side-saddled equid at seed ${seed}`, () => {
    const horse = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeHorse.create({ ...EQUID_INPUTS.pony, tack: side }, seed),
    ));
    const features = requireArchetypeFixture(compiler.model.product(horse, { type: "features" }));
    for (const leather of ["leather-left-fore", "leather-left-aft"]) {
      const bars = features.filter(({ source }) => source.path[0] === leather);
      assert.equal(bars.length, side.sideSaddle.segments, leather);
      assert.equal(bars.at(-1)!.source.feature, side.sideSaddle.segments - 1);
      for (const { frame } of bars) assert.ok(frame.translation.x > 0, leather);
    }
  });

test("builds a side-saddled horse at every seed from 0 to 99", () => {
  const faults: string[] = [];
  for (let seed = 0; seed < 100; ++seed) {
    const result = compiler.model.compile(
      AutoMovieArchetypeHorse.create({ ...EQUID_INPUTS.horse, tack: side }, seed),
    );
    if (!result.success)
      faults.push(`${seed}: ${result.errors.map((e) => e.path).join(", ")}`);
  }
  assert.deepEqual(faults, []);
});
