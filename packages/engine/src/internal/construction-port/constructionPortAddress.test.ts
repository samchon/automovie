import type { IAutoMovieConstructionPortLoop } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionPortAddress } from "./constructionPortAddress";

describe("constructionPortAddress", () => {
  // Centre 250 mm at phase 1, semi-axes 125 mm and 0.5 rad.
  const loop = (sense: 1 | -1): IAutoMovieConstructionPortLoop => ({
    centre: { station: 0.25, phase: 1 },
    semi: { stationMetres: 0.125, phaseRadians: 0.5 },
    sense,
  });

  test("starts clock zero along the positive station direction", () => {
    assert.deepEqual(constructionPortAddress(loop(1), 0, 1), [375, 1]);
  });

  test("follows the sense in phase at clock π/2", () => {
    assert.deepEqual(constructionPortAddress(loop(1), Math.PI / 2, 1), [250, 1.5]);
    assert.deepEqual(constructionPortAddress(loop(-1), Math.PI / 2, 1), [250, 0.5]);
  });

  test("scales the ray by the share", () => {
    assert.deepEqual(constructionPortAddress(loop(1), Math.PI, 0.5), [187.5, 1]);
  });

  test("reads the centre at share zero", () => {
    assert.deepEqual(constructionPortAddress(loop(1), 1, 0), [250, 1]);
  });
});
