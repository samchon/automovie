import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeBarbell } from "./AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeLandmine } from "./AutoMovieArchetypeLandmine";

const location = { file: "src/models/gym/AutoMovieArchetypeLandmine.test.ts", line: 12, column: 18 };
const landmine = GYM_INPUTS.landmine;

describe("AutoMovieArchetypeLandmine", (): void => {
  test("stands on its plate with an open tube toward the lifter", (): void => {
    const { model, reader, site } = prepareArchetype(AutoMovieArchetypeLandmine.create({ location, ...landmine }));
    assertNear(archetypeExtent(reader, "y").low, 0, "floor");
    const tube = archetypeExtent(reader, "z", ["tube"]);
    assertNear(tube.high, -landmine.arm, "closed end");
    assertNear(tube.low, -landmine.arm - landmine.depth, "mouth");
    assertNear(site("sleeve").y, landmine.pivot, "height");
    assertNear(model.properties!.mass, landmine.mass, "mass");
  });

  test("lifts, lowers and swings the tube about its pin", (): void => {
    const { reader, site } = prepareArchetype(AutoMovieArchetypeLandmine.create({ location, ...landmine }));
    const up = archetypeExtent(reader, "y", ["tube"], { lift: [60] }).high;
    const down = archetypeExtent(reader, "y", ["tube"], { lift: [-3] }).low;
    assert.ok(up > archetypeExtent(reader, "y", ["tube"]).high && down < archetypeExtent(reader, "y", ["tube"]).low);
    for (const [lift, swing] of [[60, 0], [30, 45], [0, -60]] as const) {
      const { x, y, z } = site("sleeve", { lift: [lift], swing: [swing] });
      assertNear(Math.hypot(x, y - landmine.pivot, z), landmine.arm, `${lift} ${swing}`);
    }
    assert.ok(site("sleeve", { swing: [45] }).x < 0, "toward -X");
  });

  test("meets the end of a bar whose sleeve goes into the tube", (): void => {
    const bar = prepareArchetype(AutoMovieArchetypeBarbell.create({ location, kind: "mens", ...GYM_INPUTS.barbell }, 3));
    const { affordance } = prepareArchetype(AutoMovieArchetypeLandmine.create({ location, ...landmine }));
    for (const [id, side] of [["endLeft", 1], ["endRight", -1]] as const) {
      assertNear(bar.site(id).x, side * bar.model.dimensions.length! / 2, id);
      assert.ok(bar.affordance(id).radius! <= affordance("sleeve").radius!, `${id} goes in`);
    }
  });

  test("refuses a tube without a wall and one that turns inside its post", (): void => {
    assertArchetypeRefused(AutoMovieArchetypeLandmine.create({ location, ...landmine, outer: landmine.bore }), /./);
    assertArchetypeRefused(AutoMovieArchetypeLandmine.create({ location, ...landmine, arm: 0.01 }), /clear of the post/);
  });
});
