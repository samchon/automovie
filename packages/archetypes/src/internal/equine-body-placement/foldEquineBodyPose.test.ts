import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { foldEquineBodyPose } from "./foldEquineBodyPose";

const CHAIN: readonly IAutoMovieVector3[] = [
  { x: 0.2, y: 1.4, z: 0.5 },
  { x: 0.2, y: 1.0, z: 0.5 },
  { x: 0.2, y: 0.6, z: 0.5 },
  { x: 0.2, y: 0.3, z: 0.5 },
  { x: 0.2, y: 0.1, z: 0.5 },
];

describe("foldEquineBodyPose", (): void => {
  test("copies a chain with no turns", (): void => {
    const folded: readonly IAutoMovieVector3[] = foldEquineBodyPose(CHAIN, [0, 0, 0, 0]);
    assert.deepEqual(folded, CHAIN);
    assert.notEqual(folded[0], CHAIN[0]);
  });

  test("carries everything below a turned joint about the lateral axis", (): void => {
    const folded: readonly IAutoMovieVector3[] = foldEquineBodyPose(CHAIN, [0, 90, 0, 0]);
    assert.deepEqual(folded.slice(0, 2), CHAIN.slice(0, 2));
    // A quarter turn about +X carries straight down to straight back (-Z).
    assert.ok(vclose(folded[2], { x: 0.2, y: 1.0, z: 0.1 }, 1e-12));
    assert.ok(vclose(folded[4], { x: 0.2, y: 1.0, z: -0.4 }, 1e-12));
  });

  test("keeps every bar's length and lateral place under compound turns", (): void => {
    const folded: readonly IAutoMovieVector3[] = foldEquineBodyPose(CHAIN, [-20, 45, -70, 30]);
    for (let k: number = 1; k < CHAIN.length; k++) {
      assert.ok(nclose(AutoMovieEngineVector3.distance(folded[k], folded[k - 1]), AutoMovieEngineVector3.distance(CHAIN[k], CHAIN[k - 1]), 1e-12));
      assert.ok(nclose(folded[k].x, 0.2, 1e-12));
    }
    assert.deepEqual(folded[0], CHAIN[0]);
  });
});
