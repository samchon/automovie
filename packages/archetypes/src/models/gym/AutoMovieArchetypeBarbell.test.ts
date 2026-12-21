import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeBarbell } from "./AutoMovieArchetypeBarbell";

/** The IWF's bars: the men's 2.2 m and 20 kg, the women's 2.01 m and 15 kg. */
const BARS = [
  ["mens", 2.2, 20],
  ["womens", 2.01, 15],
] satisfies [AutoMovieArchetypeBarbell.Kind, number, number][];

const location = { file: "src/models/gym/AutoMovieArchetypeBarbell.test.ts", line: 18, column: 23 };

function bar(kind: AutoMovieArchetypeBarbell.Kind, load: number) {
  const declaration = AutoMovieArchetypeBarbell.create({
    ...GYM_INPUTS.barbell, location, kind, load,
    ...(load === 0 ? {} : { disc: 0.45, stack: load === 100 ? 0.27 : 0.065 }),
  }, 3);
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
  return { model: publication.model, reader };
}

describe("AutoMovieArchetypeBarbell", (): void => {
  test("builds each IWF bar at its length and weighs it with both loads together", (): void => {
    for (const [kind, length, bareMass] of BARS) {
      assert.ok(Math.abs(archetypeExtent(bar(kind, 0).reader, "x").size - length) <= 1e-9, `${kind} length`);
      for (const load of [0, 12.5]) {
        const barbell = bar(kind, load).model;
        assert.ok(Math.abs(barbell.properties!.mass - (bareMass + 2 * load)) <= 1e-9, `${kind} ${load}`);
      }
    }
  });

  test("loads the discs outward from each inner collar's outer face and keeps the heaviest load on the bar", (): void => {
    for (const [kind, length] of BARS) {
      const collar: number = AutoMovieArchetypeBarbell.BETWEEN / 2 + AutoMovieArchetypeBarbell.SHOULDER;
      for (const side of [10, 100]) {
        const barbell = bar(kind, side).reader;
        const left = archetypeExtent(barbell, "x", ["discs-left"]);
        const right = archetypeExtent(barbell, "x", ["discs-right"]);
        assert.ok(Math.abs(left.low - collar) <= 1e-12 && Math.abs(right.high + collar) <= 1e-12, `${kind} ${side} against the collars`);
        assert.ok(left.high <= length / 2 + 1e-12 && right.low >= -length / 2 - 1e-12, `${kind} ${side} on the sleeves`);
      }
      const empty = bar(kind, 0).model;
      assert.equal(empty.parts.some(({ id }) => id.startsWith("discs")), false, `${kind} no discs on the empty bar`);
    }
  });

  test("names a grip outside the collars and refuses overlong stacks without clipping", (): void => {
    const params = { ...GYM_INPUTS.barbell, location, kind: "womens" } as const;
    const invalid = compiler.model.compile(AutoMovieArchetypeBarbell.create({
      ...params, grip: AutoMovieArchetypeBarbell.BETWEEN + 0.1,
    }, 3));
    assert.ok(!invalid.success);
    assert.ok(invalid.errors.some(({ segments }) => segments.at(-1) === "grip"));
    for (const row of [
      { grip: 1.25, hand: 0.1 },
      { load: 100, disc: 0.45, stack: 0.33 },
      { load: 10, disc: 0.45 },
    ]) {
      const result = compiler.model.compile(AutoMovieArchetypeBarbell.create({ ...params, ...row }, 3));
      assert.ok(!result.success);
    }
    assert.ok(Math.abs(bar("womens", 0).model.properties!.mass - 15) <= 1e-12);
  });
});
