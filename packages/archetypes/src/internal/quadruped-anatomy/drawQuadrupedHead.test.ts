import assert from "node:assert/strict";
import { test } from "vitest";

import { QUADRUPED_INPUTS } from "../../executable/cases/internal/QUADRUPED_INPUTS";
import { AutoMovieArchetypeQuadruped } from "../../models/animals/domestic/AutoMovieArchetypeQuadruped";
import { measureArchetypeJoin } from "../test/archetypes/measureArchetypeJoin";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

for (const kind of ["horse", "dog"] as const)
  test(`the ${kind} muzzle follows the measured poll offsets at both detail levels`, () => {
    const specimen = QUADRUPED_INPUTS[kind];
    const low = AutoMovieArchetypeQuadruped.create(specimen, 0);
    const high = AutoMovieArchetypeQuadruped.create({ ...specimen, detail: "high" }, 0);
    assert.deepEqual(high.draw, low.draw);
    const { noseLength, noseAhead, noseDrop, withersHeight } = prepareArchetype(high).model.dimensions;
    assert.ok(noseAhead! > 0 && noseDrop! > 0);
    assert.ok(Math.abs(noseLength! - Math.hypot(noseAhead!, noseDrop!)) < 1e-12);
    if (kind === "horse") {
      assert.equal(noseAhead, 0.18 * withersHeight!);
      assert.equal(noseDrop, 0.31 * withersHeight!);
    }
  });

for (const [kind, seed] of [["horse", 0], ["pony", 1]] as const)
  test(`the ${kind} muzzle encloses its resting mouth and lets the lip and jaw open`, () => {
    const { publication, reader } = prepareArchetype(AutoMovieArchetypeQuadruped.create({
      ...QUADRUPED_INPUTS[kind], detail: "high",
    }, seed), { tables: ["pose"] });
    const measure = measureArchetypeJoin(publication);
    const rest = requireArchetypeFixture(reader.read({ type: "pose", state: {} }));
    const open = requireArchetypeFixture(reader.read({
      type: "pose", state: { head: [15, 0, 0], jaw: [20, 0, 0], lip: [-90, 0, 0] },
    }));
    for (const part of ["jaw", "lip", "leftNostril", "rightNostril"]) {
      const closed = measure(rest, "head", part);
      assert.equal(closed.otherInside, 1, part);
      assert.equal(closed.relation, "contained", part);
      const moved = measure(open, "head", part);
      if (part === "jaw" || part === "lip") {
        assert.ok(moved.otherInside < 1, part);
        assert.ok(moved.otherInside > 0, part);
      } else {
        assert.equal(moved.otherInside, 1, part);
        assert.equal(moved.relation, "contained", part);
        assert.ok(Math.abs(closed.gap - moved.gap) < 1e-10, part);
      }
    }
  });
