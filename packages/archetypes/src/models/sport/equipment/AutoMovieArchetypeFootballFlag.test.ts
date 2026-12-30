import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { listArchetypeFaults } from "../../../executable/cases/internal/listArchetypeFaults";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeFootballFlag } from "./AutoMovieArchetypeFootballFlag";

test("reports the stated strip count without inventing a partial flag", () => {
  for (const lengths of [0, 2.5]) {
    const flag = AutoMovieArchetypeFootballFlag.create({ lengths, mass: 0.02 });
    assert.equal(flag.parts.length, 0);
    assert.deepEqual(flag.sites?.map(({ id }) => id), ["mount"]);
    const findings: unknown[] = [];
    AutoMovieGeometryModel.visitModelGroups(
      flag.groups ?? [],
      {},
      ({ segments, value }) => findings.push([segments.at(-1), value]),
      () => assert.fail("A refused strip count must add no group members."),
    );
    assert.deepEqual(findings, [["lengths", lengths]]);
    const faults = listArchetypeFaults(archetypeFamilyCompiler.model.compile(flag));
    assert.ok(faults.some(({ segments, value }) => segments.at(-1) === "lengths" && value === lengths));
  }
});

test("keeps the clip fixed while the free strip folds in either direction", () => {
  for (const lengths of [2, 5]) {
    const { site, affordance, reader } = prepareArchetype(AutoMovieArchetypeFootballFlag.create({
      length: 0.4, width: 0.05, thickness: 0.002, lengths, fold: 60, mass: 0.02,
    }, 1));
    assertNear(archetypeExtent(reader, "x").size, 0.05, "strip width");
    assertNear(site("grip").y, -0.2, "grip halfway down");
    assertNear(affordance("grip").aperture!, 0.002, "thickness");
    assertNear(affordance("grip").length!, 0.4 / lengths, "one length");
    for (const fold of [-60, -30, 0, 30, 60]) {
      const state = { fold1: [fold] };
      const tip = site("tip", state);
      const first = 0.4 / lengths;
      const rest = 0.4 - first;
      assertNear(site("mount", state).y, 0, "clip");
      assertNear(tip.y, -first - rest * Math.cos(fold * Math.PI / 180), "drop");
      assertNear(Math.abs(tip.z), rest * Math.abs(Math.sin(fold * Math.PI / 180)), "fold");
      assertNear(tip.z, -site("tip", { fold1: [-fold] }).z, "opposite travel");
    }
  }
});
