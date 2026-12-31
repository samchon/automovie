import assert from "node:assert/strict";
import { test } from "vitest";

import { FIELD_IMPLEMENTS_HANDSPIKE } from "../../../internal/hand-tool-geometry/FIELD_IMPLEMENTS_HANDSPIKE";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageTrailHandspike } from "./AutoMovieArchetypeStageTrailHandspike";

test("stands a trail handspike on its conical foot at published length and mass", () => {
  const part = AutoMovieArchetypeStageTrailHandspike.part();
  assertObjectPart(part, {
    kg: 7.25 * 0.45359237,
    size: [undefined, 1.3462, undefined],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["face", "grip"]);
});

test("places face downward at the foot and grip along the tapered lever", () => {
  const length = FIELD_IMPLEMENTS_HANDSPIKE.length;
  const foot = FIELD_IMPLEMENTS_HANDSPIKE.conical;
  return readObjects({ spike: AutoMovieArchetypeStageTrailHandspike.part() }, ({ site }) => {
    assertTriple(site("spike", "face").at, [0, 0, 0], "face");
    assertTriple(site("spike", "face").out, [0, -1, 0], "face out");
    assertTriple(site("spike", "grip").at, [0, foot + 0.5 * (length - foot), 0], "grip");
  });
});

test("includes the ring mass at both details and seats the strap and stop", () => {
  const sizes = {
    length: 1.2, footLength: 0.2, lowerDiameter: 0.05, largestDiameter: 0.07,
    upperDiameter: 0.045, stopHeight: 0.18, stopReach: 0.01,
    build: { stop: 0.016, plate: 0.004, strap: 0.05, strapInset: 0.08, ring: 0.035, bar: 0.006 },
  };
  const { model, site } = prepareArchetype(AutoMovieArchetypeStageTrailHandspike.create({ ...sizes, mass: 2.9 }, 1));
  assert.ok(Math.abs(model.properties!.mass - 2.9) <= 1e-9);
  assert.ok(Math.abs(site("grip").y - 0.7) <= 1e-9);
  const part = AutoMovieArchetypeStageTrailHandspike.part({ ...sizes, kg: 2.9 });
  const fixture = openPartFixture({
    low: AutoMovieArchetypePart.use(part, { detail: "low" }), high: AutoMovieArchetypePart.use(part, { detail: "high" }),
  });
  try {
    const ring = (id: string) => {
      const masses = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id }, { type: "masses" },
      ));
      assert.ok(Math.abs(fixture.weigh(id).mass - 2.9) <= 1e-9);
      const cells = Object.entries(masses).filter(([name]) => name.includes("ring:"));
      assert.ok(cells.length && cells.every(([, mass]) => mass > 0));
      return cells.reduce((total, [, mass]) => total + mass, 0);
    };
    assert.ok(Math.abs(ring("low") - ring("high")) <= 1e-12);
  } finally {
    fixture.close();
  }
  readPartPieces(part, (extent, points) => {
    const bottom = points("foot").filter(([, y]) => Math.abs(y) <= 1e-9);
    assert.ok(Math.abs(Math.max(...bottom.map(([x]) => x)) - 0.025) <= 1e-9);
    assert.ok(Math.abs(extent("stop").y.high - 0.18) <= 1e-9);
    assert.ok(Math.abs(extent("strap").y.high - 1.145) <= 1e-9);
    assert.ok(Math.abs(extent("strap").x.size - 0.053) <= 1e-9);
    assert.ok(Math.abs(extent("ring").z.high - 0.1025) <= 1e-9);
  });
});
