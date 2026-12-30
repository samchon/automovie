import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeClayWorkpiece } from "./AutoMovieArchetypeClayWorkpiece";

const { REFERENCE, create } = AutoMovieArchetypeClayWorkpiece;
const stages = (["mound", "opened", "cylinder", "vessel"] as const).map(
  (kind) => ({ kind, ...REFERENCE[kind] }),
);

test("lays out every stage alike, so one is worked into the next", () => {
  const [first, ...later] = stages.map((stage) => {
    const { model } = prepareArchetype(create(stage));
    return {
      parts: model.parts.map(({ id, geometry }) => ({
        id,
        vertices: geometry.type === "mesh" ? geometry.mesh.positions.length : null,
        indices: geometry.type === "mesh" ? geometry.mesh.indices : null,
      })),
      sites: model.affordances.map(({ id }) => id),
    };
  });
  for (const stage of later) assert.deepEqual(stage, first);
});

test("works one lump through its later stages, the hands going along", () => {
  const mound = stages[0]!;
  assert.equal(create(mound).formings, undefined);
  const lump = create({ ...mound, later: stages.slice(1) });
  assert.deepEqual(lump.rig?.channels?.[0]?.range, { least: 0, most: 3 });
  assert.deepEqual(
    lump.formings?.map(({ part, rows }) => [part, rows.map(({ at }) => at)]),
    [["floor", [0, 1, 2, 3]], ["wall", [0, 1, 2, 3]]],
  );
  const { site } = prepareArchetype(lump);
  for (const [i, stage] of stages.entries()) {
    const pose = { worked: [i] };
    assertNear(site("rimTop", pose).y, stage.height, stage.kind + " rim");
    assertNear(site("inside", pose).y, stage.floorThickness, stage.kind + " floor");
    assertNear(site("leftOuterWall", pose).x, stage.bellyDiameter / 2, stage.kind + " wall");
    if (i === 0) continue;
    const before = stages[i - 1]!;
    const between = { worked: [i - 0.5] };
    assertNear(site("rimTop", between).y, (before.height + stage.height) / 2, "moving rim");
    assertNear(
      site("inside", between).y,
      (before.floorThickness + stage.floorThickness) / 2,
      "moving floor",
    );
  }
});
