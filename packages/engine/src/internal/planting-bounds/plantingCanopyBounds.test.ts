import type {
  IAutoMoviePlantingBranch,
  IAutoMoviePlantingLeaf,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { plantingCanopyBounds } from "./plantingCanopyBounds";

const trunk: IAutoMoviePlantingBranch = {
  id: "trunk",
  parent: null,
  level: 0,
  start: { x: 0, y: 0, z: 0 },
  end: { x: 0, y: 2, z: 0 },
  radiusStart: 0.1,
  radiusEnd: 0.05,
  pruned: false,
};

test("bounds nothing for an empty plant", () => {
  assert.equal(plantingCanopyBounds([], []), null);
});

test("widens a vertical stem by its larger end radius across the axis only", () => {
  // u = (0, 1, 0): the support is r on x and z and 0 along y.
  assert.deepEqual(plantingCanopyBounds([trunk], []), {
    min: { x: -0.1, y: 0, z: -0.1 },
    max: { x: 0.1, y: 2, z: 0.1 },
  });
});

test("encloses an upright leaf card's XY corners, not its depth", () => {
  const leaf: IAutoMoviePlantingLeaf = {
    id: "trunk:leaf#0",
    branch: "trunk",
    translation: { x: 1, y: 1, z: 1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 2, y: 4, z: 9 },
  };
  assert.deepEqual(plantingCanopyBounds([], [leaf]), {
    min: { x: 0, y: -1, z: 1 },
    max: { x: 2, y: 3, z: 1 },
  });
});

test("treats a zero-length stem as vertical", () => {
  const stub: IAutoMoviePlantingBranch = {
    ...trunk,
    end: trunk.start,
    radiusStart: 0.2,
    radiusEnd: 0.2,
  };
  assert.deepEqual(plantingCanopyBounds([stub], []), {
    min: { x: -0.2, y: 0, z: -0.2 },
    max: { x: 0.2, y: 0, z: 0.2 },
  });
});
