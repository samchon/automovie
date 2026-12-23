import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeCurlBar } from "./AutoMovieArchetypeCurlBar";

const location = { file: "src/models/gym/AutoMovieArchetypeCurlBar.test.ts", line: 11, column: 18 };
const bar = GYM_INPUTS.curlBar;
const discs = { load: 10, stack: 0.05, disc: 0.28 };

describe("AutoMovieArchetypeCurlBar", (): void => {
  test("is as long and as heavy as its maker states, bare and loaded", (): void => {
    const bare = prepareArchetype(AutoMovieArchetypeCurlBar.create({ location, ...bar }));
    assert.ok(Math.abs(archetypeExtent(bare.reader, "x").size - 54.5 * 0.0254) <= 1e-9, "54.5 inches");
    assertNear(bare.model.properties!.mass, bar.mass, "bare");
    const loaded = prepareArchetype(AutoMovieArchetypeCurlBar.create({ location, ...bar, discs }));
    assertNear(loaded.model.properties!.mass, bar.mass + 2 * discs.load, "loaded");
    assertNear(archetypeExtent(loaded.reader, "y", ["discs-left"]).size, discs.disc, "disc");
  });

  test("slants the inner and the outer grip of each hand opposite ways", (): void => {
    const { affordance, site } = prepareArchetype(AutoMovieArchetypeCurlBar.create({ location, ...bar }));
    for (const [inner, outer, side] of [["leftInner", "leftOuter", 1], ["rightInner", "rightOuter", -1]] as const) {
      assertNear(site(inner).x, side * (bar.middle + bar.inner) / 2, inner);
      assertNear(site(outer).x, side * (bar.middle / 2 + bar.inner + bar.outer / 2), outer);
      for (const id of [inner, outer]) {
        assertNear(site(id).y, -bar.camber / 2, `${id} height`);
        // The grip's +X, turned out of the model's, keeps its slope.
        const { x, y, z, w } = affordance(id).frame.rotation;
        const along = { x: 1 - 2 * (y * y + z * z), y: 2 * (x * y + w * z) };
        const run = id === inner ? bar.inner : bar.outer;
        const falls = (id === inner ? -1 : 1) * side;
        assertNear(along.y / along.x, falls * bar.camber / run, `${id} slope`);
      }
    }
  });

  test("seats the next plate against the collar or the discs and turns it with its sleeve", (): void => {
    const bare = prepareArchetype(AutoMovieArchetypeCurlBar.create({ location, ...bar }));
    const loaded = prepareArchetype(AutoMovieArchetypeCurlBar.create({ location, ...bar, discs }));
    assertNear(bare.site("sleeveLeft").x, bar.between / 2 + bar.collar, "bare");
    assertNear(loaded.site("sleeveRight").x, -(bar.between / 2 + bar.collar + discs.stack), "loaded");
    assert.equal(bare.affordance("sleeveLeft").rides, "spinLeft");
    const turning = loaded.affordance("spinLeft").parts;
    const named = loaded.model.parts.filter(({ id }) => turning?.includes(id)).map(({ name }) => name);
    assert.deepEqual([...new Set(named)].sort(), ["discs-left", "sleeve-left"]);
  });

  test("refuses grips wider than the bar and a stack longer than its sleeve", (): void => {
    assertArchetypeRefused(AutoMovieArchetypeCurlBar.create({ location, ...bar, outer: 0.4 }), /between the collars/);
    assertArchetypeRefused(AutoMovieArchetypeCurlBar.create({
      location, ...bar, discs: { ...discs, stack: 0.3 },
    }), /fits on its sleeve/);
  });
});
