import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { humanMediumTerrainPace } from "./humanMediumTerrainPace";

describe("humanMediumTerrainPace", () => {
  test("slows sand (2.1) and mud (1.8) by 1 / sqrt(eta) independently of sink depth", () => {
    // Pandolf, Givoni and Goldman (1977): loose sand eta = 2.1, bog/mud eta = 1.8.
    for (const depth of [0, 0.15]) {
      assert.ok(
        nclose(humanMediumTerrainPace("sand", depth), 1 / Math.sqrt(2.1), 1e-12),
      );
      assert.ok(
        nclose(humanMediumTerrainPace("mud", depth), 1 / Math.sqrt(1.8), 1e-12),
      );
    }
  });

  test("slows soft snow by 1 / sqrt(1 + 13 * depth) and keeps unit pace at zero depth or on ice", () => {
    assert.equal(humanMediumTerrainPace("snow", 0), 1);
    assert.ok(
      nclose(humanMediumTerrainPace("snow", 0.1), 1 / Math.sqrt(2.3), 1e-12),
    );
    assert.ok(
      humanMediumTerrainPace("snow", 0.2) < humanMediumTerrainPace("snow", 0.1),
    );
    assert.equal(humanMediumTerrainPace("ice", 0.05), 1);
  });
});
