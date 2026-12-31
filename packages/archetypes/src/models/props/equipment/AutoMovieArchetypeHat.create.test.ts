import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeHat } from "./AutoMovieArchetypeHat";

test("fits a tapered hat from either crown measure and either brim measure", () => {
  const base = {
    style: "brimHat", sizes: "specimen", height: 0.12, thickness: 0.004, mass: 0.18,
    build: { taper: 0.8, pinch: 0.014 },
  } as const;
  for (const crown of [{ headRound: 0.2 * Math.PI }, { depth: 0.2 }]) {
    for (const edge of [{ brim: 0.06 }, { width: 0.32 }, { width: 0.32, brim: 0.06 }]) {
      const hat = prepareArchetype(AutoMovieArchetypeHat.create({ ...base, ...crown, ...edge }));
      assertNear(archetypeExtent(hat.reader, "x", ["brim"]).size, 0.32, "outer brim");
      assertNear(archetypeExtent(hat.reader, "x", ["top"]).size, 0.16, "tapered top");
      assertNear(archetypeExtent(hat.reader, "y", ["top"]).low, 0.116, "inside top");
      assertNear(hat.site("wear").y, 0.116, "seat");
      assertNear(hat.affordance("band").radius!, 0.096, "clear opening");
      assertNear(hat.affordance("crownTop").width!, 0.16, "palm");
      assertNear(hat.site("grip").x, -0.146, "right pinch");
      assertNear(hat.site("leftBrim").x, 0.146, "left pinch");
      assertNear(hat.site("frontBrim").z, 0.146, "front pinch");
      assertNear(hat.affordance("grip").aperture!, 0.004, "one ply");
    }
    const conflict = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeHat.create({ ...base, ...crown, width: 0.32, brim: 0.08 }),
    );
    assert.ok(!conflict.success);
    assert.ok(conflict.errors.some(({ reason, path }) => /brim/iu.test(reason + path)));
  }
});

test("places both cap pinches at the selected station of an arched visor", () => {
  const outline = [{ turn: 30, reach: 0.8, rise: 0.75 }, { turn: 60, reach: 0.25, rise: 0 }];
  for (const [pinch, x, y, z] of [
    [0, 0.077, 0.017, 0.077 * Math.sqrt(3)],
    [1, 0.055 * Math.sqrt(3), 0.002, 0.055],
  ] as const) {
    const cap = prepareArchetype(AutoMovieArchetypeHat.create({
      style: "baseballCap", height: 0.12, thickness: 0.004, mass: 0.15,
      depth: 0.18, visorLength: 0.08, build: { side: 0.4, arch: 0.25, pinch, outline, palm: 0.5 },
    }));
    assertNear(archetypeExtent(cap.reader, "y", ["side"]).size, 0.048, "straight crown");
    assertNear(archetypeExtent(cap.reader, "z", ["visor"]).high, 0.17, "visor tip");
    assertNear(cap.site("frontBrim").z, 0.17, "centre of visor");
    assertNear(cap.site("frontBrim").y, 0.022, "arch");
    assertNear(cap.affordance("crownTop").width!, 0.09, "palm");
    for (const side of ["leftBrim", "grip"] as const) {
      const point = cap.site(side);
      assertNear(point.x, side === "leftBrim" ? x : -x, side);
      assertNear(point.y, y, side);
      assertNear(point.z, z, side);
    }
  }
});

test("pinches both plies of the turned cuff below the beanie dome", () => {
  const hat = prepareArchetype(AutoMovieArchetypeHat.create({
    style: "beanie", height: 0.2, thickness: 0.004, mass: 0.1,
    depth: 0.2, cuffHeight: 0.05, build: { lip: 0.4, palm: 0.3 },
  }));
  assertNear(archetypeExtent(hat.reader, "y", ["cuff"]).high, 0.05, "fold");
  assertNear(archetypeExtent(hat.reader, "y", ["crown"]).low, 0.05, "start of dome");
  assertNear(hat.site("wear").y, 0.196, "inside top");
  assertNear(hat.affordance("crownTop").width!, 0.06, "palm");
  assertNear(hat.affordance("band").radius!, 0.092, "opening inside two plies");
  assertNear(hat.site("grip").x, -0.096, "right cuff");
  assertNear(hat.site("leftBrim").x, 0.096, "left cuff");
  assertNear(hat.site("frontBrim").z, 0.096, "front cuff");
  for (const site of ["leftBrim", "frontBrim", "grip"] as const) {
    assertNear(hat.site(site).y, 0.02, "pinch height");
    assertNear(hat.affordance(site).aperture!, 0.008, "two plies");
  }
});
