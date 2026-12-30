import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { listArchetypeFaults } from "../../../executable/cases/internal/listArchetypeFaults";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeLacrosseCrosse } from "./AutoMovieArchetypeLacrosseCrosse";

test("keeps each stated lace and reports a short or fractional lacing", () => {
  for (const laces of [4, 9, 2, 3.5]) {
    const stick = AutoMovieArchetypeLacrosseCrosse.create({ mass: 0.28, depth: 0.025, laces }, 3);
    if (laces === 4 || laces === 9) {
      const { model, site } = prepareArchetype(stick);
      const strings = model.parts.filter(({ id }) => id.startsWith("mesh-"));
      assert.equal(strings.length, laces);
      assert.ok(site("grip").y > site("pocket").y);
    } else {
      assert.ok(stick.parts.every(({ id }) => !id.startsWith("mesh-")));
      const findings: unknown[] = [];
      AutoMovieGeometryModel.visitModelGroups(
        stick.groups ?? [],
        {},
        ({ segments, value }) => findings.push([segments.at(-1), value]),
        () => assert.fail("A refused lace count must add no group members."),
      );
      assert.deepEqual(findings, [["laces", laces]]);
      const faults = listArchetypeFaults(archetypeFamilyCompiler.model.compile(stick));
      assert.ok(faults.some(({ segments, value }) => segments.at(-1) === "laces" && value === laces));
    }
  }
});
