import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { SNOW_PER_METRE } from "./human-medium-walk-data/SNOW_PER_METRE";
import { TERRAIN } from "./human-medium-walk-data/TERRAIN";
import { humanMediumTerrainPace } from "./humanMediumTerrainPace";

describe("humanMediumTerrainPace", () => {
  test("slows sand and mud by the root of their terrain factors whatever the depth", () => {
    for (const kind of ["sand", "mud"] as const)
      for (const depth of [0, 0.1])
        assert.equal(humanMediumTerrainPace(kind, depth), 1 / Math.sqrt(TERRAIN[kind]));
  });

  test("slows soft snow with the depth sunk, from the land pace at none", () => {
    assert.equal(humanMediumTerrainPace("snow", 0), 1);
    assert.equal(humanMediumTerrainPace("snow", 0.1), 1 / Math.sqrt(1 + SNOW_PER_METRE * 0.1));
    assert.ok(humanMediumTerrainPace("snow", 0.2) < humanMediumTerrainPace("snow", 0.1));
  });

  test("keeps the land pace on ice", () => {
    assert.equal(humanMediumTerrainPace("ice", 0), 1);
  });
});
