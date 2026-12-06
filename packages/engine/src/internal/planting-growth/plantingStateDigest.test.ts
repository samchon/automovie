import type { IAutoMoviePlantingState } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { plantingStateDigest } from "./plantingStateDigest";

function state(stage: number, endY: number = 2): IAutoMoviePlantingState {
  return {
    domain: "shrub",
    stage,
    branches: [
      {
        id: "trunk",
        parent: null,
        level: 0,
        start: { x: 0, y: 0, z: 0 },
        end: { x: 0, y: endY, z: 0 },
        radiusStart: 0.1,
        radiusEnd: 0.05,
        pruned: false,
      },
    ],
    leaves: [],
    bounds: null,
  };
}

test("hashes an empty stage-zero state as 24 zero bytes", () => {
  // FNV-1a 32 over three float64 zeros; one zero byte alone gives 050c5d1f.
  assert.equal(
    plantingStateDigest({ ...state(0), branches: [] }),
    "e2ba14a5",
  );
});

test("pads to eight hexadecimal digits and repeats for equal geometry", () => {
  const digest: string = plantingStateDigest(state(1));
  assert.match(digest, /^[0-9a-f]{8}$/);
  assert.equal(plantingStateDigest(state(1)), digest);
});

test("changes with a coordinate, the stage and a signed zero, not with ids", () => {
  const digest: string = plantingStateDigest(state(1));
  assert.notEqual(plantingStateDigest(state(1, 2.5)), digest);
  assert.notEqual(plantingStateDigest(state(0.5)), digest);
  assert.notEqual(
    plantingStateDigest({ ...state(0), branches: [] }),
    plantingStateDigest({ ...state(-0), branches: [] }),
  );
  assert.equal(plantingStateDigest({ ...state(1), domain: "other" }), digest);
});
