import type { IAutoMovieModelDrawing } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { scaled } from "../../internal/authored-measures/scaled";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeBarbell } from "../gym/AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeDetail as Detail } from "./AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "./AutoMovieArchetypeSketch";

test("low detail never reads the drawing list and high detail preserves rotating sleeves and grips", () => {
  const width = { dimension: "diameter" } as const;
  const span = { dimension: "between" } as const;
  const form = Sketch.revolve([
    { x: scaled(0.45, width), y: scaled(-0.5, span) },
    { x: scaled(0.5, width), y: scaled(-0.49, span) },
    { x: scaled(0.5, width), y: scaled(0.49, span) },
    { x: scaled(0.45, width), y: scaled(0.5, span) },
  ]);
  for (const [kind, seed] of [["mens", 17], ["womens", 23]] as const) {
    const base = AutoMovieArchetypeBarbell.create({ ...GYM_INPUTS.barbell, kind }, seed);
    const bar = { ...base, parts: base.parts.map((part) => ({ ...part, roughness: 0.35 })) };
    const unused = { get drawings(): never { return assert.fail("low mode read a drawing"); } };
    assert.equal(Detail.apply(bar, unused), bar);
    const low = Detail.apply(bar, { detail: "low", drawings: [{ part: "shaft", form }] });
    const high = Detail.apply(bar, { detail: "high", drawings: [{ part: "shaft", form }] });
    assertArchetypeDetail(low, high, [{ spinLeft: [90], spinRight: [-135] }]);
    assert.deepEqual(Detail.apply(high, { detail: "low", drawings: [] }), low);
    assert.equal(Detail.apply(bar, { detail: "high", drawings: [] }), bar);
  }
});

test("a broken drawing leaves the original model available with a named finding", () => {
  const model = AutoMovieArchetypeBarbell.create({ ...GYM_INPUTS.barbell, kind: "mens" }, 3);
  const form: IAutoMovieModelDrawing.IBevel = { type: "bevel", width: 1, height: 1, depth: 1, inset: 0.5 };
  assertArchetypeFault(Detail.apply(model, { detail: "high", drawings: [{ part: "shaft", form }] }), /Bevel inset/);
});
