import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeDoubleScull } from "./AutoMovieArchetypeDoubleScull";

describe("AutoMovieArchetypeDoubleScull vehicle", (): void => {
  test("reports the hull waterline and the two sculling stations with their oars", (): void => {
    const hull = requireArchetypeFixture(
      AutoMovieArchetypeDoubleScull.create({}, 1),
    );
    const sheet = AutoMovieArchetypeDoubleScull.vehicle(hull);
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
  });
});
