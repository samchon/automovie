import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeTrapBar } from "./AutoMovieArchetypeTrapBar";

const bar = GYM_INPUTS.trapBar;

describe("AutoMovieArchetypeTrapBar", (): void => {
  test("is as long, wide and heavy as stated and weighs both its loads", (): void => {
    const bare = prepareArchetype(AutoMovieArchetypeTrapBar.create({ ...bar }));
    assertNear(archetypeExtent(bare.reader, "x").size, bar.between + 2 * (bar.collar + bar.loadable), "length");
    assertNear(archetypeExtent(bare.reader, "z").size, bar.width + bar.tube, "width over the tubes");
    assertNear(bare.model.properties!.mass, bar.mass, "bare");
    const discs = { load: 60, stack: 0.12, disc: 0.45 };
    const loaded = prepareArchetype(AutoMovieArchetypeTrapBar.create({ ...bar, discs }));
    assertNear(loaded.model.properties!.mass, bar.mass + 120, "loaded");
  });

  test("puts a handle at either side of the lifter, low and raised, joined to the frame", (): void => {
    const { affordance, site } = prepareArchetype(AutoMovieArchetypeTrapBar.create({ ...bar }));
    for (const [low, high, side] of [["leftGrip", "leftHighGrip", 1], ["rightGrip", "rightHighGrip", -1]] as const) {
      assertNear(site(low).x, side * bar.spacing / 2, low);
      assertNear(site(high).y - site(low).y, bar.raise, high);
      assertNear(affordance(low).aperture!, bar.handleDiameter, low);
    }
    // A slanted side runs from a corner of the flat front to the point. Where it
    // passes the handle's place it stands this share of the half width out, so a
    // handle as long as twice that ends on the axes of both sides.
    const share = (bar.between - bar.spacing) / (bar.between - bar.flat);
    for (const id of ["leftGrip", "rightGrip", "leftHighGrip", "rightHighGrip"] as const) {
      assertNear(affordance(id).length!, bar.width * share, `${id} from side to side`);
      assertNear(site(id).z, 0, `${id} middle`);
    }
  });

  test("leaves the raised handles out where the bar has none", (): void => {
    const { raise, ...flat } = bar;
    const { model } = prepareArchetype(AutoMovieArchetypeTrapBar.create({ ...flat }));
    assert.ok(raise > 0 && model.affordances.every(({ id }) => !id.endsWith("HighGrip")));
  });

  test("reports handles outside the slanted sides and a raised handle inside the low one", (): void => {
    for (const [change, reason] of [
      [{ spacing: bar.flat - 0.05 }, "The handles run between the slanted sides."],
      [{ spacing: bar.between }, "The handles run between the slanted sides."],
      [{ raise: 0.02 }, "The raised handle clears the low one."],
    ] as const)
      assertArchetypeFault(AutoMovieArchetypeTrapBar.create({ ...bar, ...change }), reason);
  });
});
