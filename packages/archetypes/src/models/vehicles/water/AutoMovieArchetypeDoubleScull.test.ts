import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { readRunningGear } from "../../../internal/test/archetypes/readRunningGear";
import { AutoMovieArchetypeDoubleScull } from "./AutoMovieArchetypeDoubleScull";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

describe("AutoMovieArchetypeDoubleScull vehicle", (): void => {
  test("reports the hull waterline and the two sculling stations with their oars", (): void => {
    const publication = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypeDoubleScull.create({ location: { file: "src/models/vehicles/water/AutoMovieArchetypeDoubleScull.test.ts", line: 14, column: 30 }, }, 1)),
    );
    const hull = publication.model;
    const sheet = readRunningGear(compiler, publication);
    assert.equal(sheet.type, "hull");
    assert.deepEqual(
      sheet.samples.map((point) => [point.x, point.y, point.z]),
      [
        [0, 0, hull.dimensions.length! / 2],
        [0, 0, -hull.dimensions.length! / 2],
        [hull.dimensions.beam! / 2, 0, 0],
        [-hull.dimensions.beam! / 2, 0, 0],
      ],
    );
    assert.deepEqual(
      sheet.rowers?.map(({ slide, oars }) => [slide, oars.length]),
      [
        ["bowSlide", 2],
        ["strokeSlide", 2],
      ],
    );
    for (const { oars } of sheet.rowers ?? [])
      for (const oar of oars) {
        assert.ok(oar.sweep && oar.dip && oar.feather && oar.handle);
      }
    for (const station of ["bow", "stroke"] as const) {
      const seat = hull.affordances.find(({ id }) => id === `${station}Seat`);
      assert.deepEqual(seat?.footrests, {
        left: `${station}LeftFoot`,
        right: `${station}RightFoot`,
      });
    }
  });
});
