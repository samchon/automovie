import type { IAutoMovieIndexedSoftCloth } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shortestIndexedSoftClothRest } from "./shortestIndexedSoftClothRest";

describe("shortestIndexedSoftClothRest", () => {
  const panel = (rest: number[]): IAutoMovieIndexedSoftCloth => ({
    type: "indexed-cloth",
    version: 1,
    id: "panel",
    units: "meter",
    rest,
    mass: [1, 1, 1, 1],
    indices: [0, 1, 2, 1, 0, 3],
    solver: {
      fixedStepDuration: 1 / 60,
      gravity: { x: 0, y: 0, z: 0 },
      drag: 0,
      iterations: 1,
      referenceSpeed: 1,
      maxSteps: 1,
      stretchCompliance: 0,
    },
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  });

  test("reads the shortest rest edge across the triangles", () => {
    assert.equal(shortestIndexedSoftClothRest(panel([0, 0, 0, 3, 0, 0, 0, 4, 0, 0, -4, 0])), 3);
    assert.equal(shortestIndexedSoftClothRest(panel([0, 0, 0, 3, 0, 0, 0, 4, 0, 0, -2, 0])), 2);
  });

  test("refuses a degenerate rest triangle", () => {
    assert.throws(
      () => shortestIndexedSoftClothRest(panel([0, 0, 0, 3, 0, 0, 6, 0, 0, 0, -4, 0])),
      /degenerate rest triangle/,
    );
  });
});
