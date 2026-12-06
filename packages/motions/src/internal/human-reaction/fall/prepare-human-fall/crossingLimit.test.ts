import { AutoMovieEngineGravity } from "@automovie/engine";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { crossingLimit } from "./crossingLimit";

const G: number = AutoMovieEngineGravity.STANDARD;

/** Time to fall `depth` from rest under quadratic drag k: acosh(e^(k d)) / sqrt(g k). */
function dragFall(k: number, depth: number): number {
  return Math.acosh(Math.exp(k * depth)) / Math.sqrt(G * k);
}

test("bounds the drag fall time from rest for every drag in the band", () => {
  for (const drop of [0.2, 1, 4, 20])
    for (const [lowK, highK] of [
      [0.001, 0.01],
      [0.01, 0.2],
      [0.1, 0.1],
    ] as const) {
      const limit: number = crossingLimit(
        { position: { x: 0, y: drop, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
        lowK,
        highK,
        drop,
      );
      for (const k of [lowK, (lowK + highK) / 2, highK])
        assert.ok(limit >= dragFall(k, drop), `drop ${drop}, k ${k}`);
      assert.ok(limit >= Math.sqrt((2 * drop) / G), `vacuum ${drop}`);
    }
});

test("adds the rise of an upward launch before the descent", () => {
  const rest: number = crossingLimit(
    { position: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 0, z: 0 } },
    0.01,
    0.05,
    1,
  );
  const thrown: number = crossingLimit(
    { position: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 3, z: 0 } },
    0.01,
    0.05,
    1,
  );
  assert.ok(thrown > rest + 3 / G);
});
