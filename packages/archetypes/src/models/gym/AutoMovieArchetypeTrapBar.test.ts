import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeTrapBar } from "./AutoMovieArchetypeTrapBar";

const location = { file: "src/models/gym/AutoMovieArchetypeTrapBar.test.ts", line: 12, column: 18 };
const bar = GYM_INPUTS.trapBar;

describe("AutoMovieArchetypeTrapBar", (): void => {
  test("is as long, wide and heavy as stated and weighs both its loads", (): void => {
    const bare = prepareArchetype(AutoMovieArchetypeTrapBar.create({ location, ...bar }));
    assertNear(archetypeExtent(bare.reader, "x").size, bar.between + 2 * (bar.collar + bar.loadable), "length");
    assertNear(archetypeExtent(bare.reader, "z").size, bar.width + bar.tube, "width over the tubes");
    assertNear(bare.model.properties!.mass, bar.mass, "bare");
    const discs = { load: 60, stack: 0.12, disc: 0.45 };
    const loaded = prepareArchetype(AutoMovieArchetypeTrapBar.create({ location, ...bar, discs }));
    assertNear(loaded.model.properties!.mass, bar.mass + 120, "loaded");
  });

  test("puts a handle at either side of the lifter, low and raised, joined to the frame", (): void => {
    const { affordance, reader, site } = prepareArchetype(AutoMovieArchetypeTrapBar.create({ location, ...bar }));
    for (const [low, high, side] of [["leftGrip", "leftHighGrip", 1], ["rightGrip", "rightHighGrip", -1]] as const) {
      assertNear(site(low).x, side * bar.spacing / 2, low);
      assertNear(site(high).y - site(low).y, bar.raise, high);
      assertNear(affordance(low).aperture!, bar.handleDiameter, low);
    }
    const share = (bar.between - bar.spacing) / (bar.between - bar.flat);
    assertNear(affordance("leftGrip").length!, bar.width * share, "from side to side");
    for (const end of ["front", "rear"]) {
      const { metres } = requireArchetypeFixture(reader.read({
        type: "gap", state: {}, from: ["handle-left"], to: [`frame-${end}-left`],
      }));
      assert.ok(metres <= 1e-9, `${end} end: ${metres}`);
    }
  });

  test("leaves the raised handles out where the bar has none", (): void => {
    const { raise, ...flat } = bar;
    const { model } = prepareArchetype(AutoMovieArchetypeTrapBar.create({ location, ...flat }));
    assert.ok(raise > 0 && model.affordances.every(({ id }) => !id.endsWith("HighGrip")));
  });

  test("refuses handles outside the slanted sides and a raised handle inside the low one", (): void => {
    for (const change of [{ spacing: bar.flat - 0.05 }, { spacing: bar.between }, { raise: 0.02 }])
      assertArchetypeRefused(AutoMovieArchetypeTrapBar.create({ location, ...bar, ...change }), /./);
  });
});
