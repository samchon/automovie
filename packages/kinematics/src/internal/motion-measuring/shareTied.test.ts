import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGearTie } from "./IGearTie";
import { shareTied } from "./shareTied";

const gives = (coordinate: number, raising: number, lowering: number = raising) => ({ coordinate, raising, lowering });
const tie = (...factors: readonly number[]): IGearTie => ({ coordinates: [...factors.keys()], factors });

test.each([
  // The follower gives nothing, so the coupling passes its 30 on as 60, and the leader bears 70 of 100.
  ["a follower without a strength", [10, 30], [gives(0, 100), gives(1, 0)], tie(1, -0.5), 0.7],
  ["two that share one load", [100, 0], [gives(0, 100), gives(1, 100)], tie(1, 1), 0.5],
  ["one that is stronger one way", [90, 0], [gives(0, 60, 1), gives(1, 30, 1)], tie(1, -1), 1],
  ["two that need no strength", [40, -20], [gives(0, 100), gives(1, 100)], tie(1, -0.5), 0],
  ["two followers that ask for different loads", [10, 10], [gives(0, 0), gives(1, 0), gives(2, 5)], tie(1, 0.5, 1), Infinity],
] as const)("one coupling between %s gives the share that the whole program finds", (_, loads, strengths, coupling, share) => {
  const all: Float64Array = Float64Array.from([...loads, 0]);
  const one: number = shareTied(all, strengths, [coupling]);
  assert.ok(share === one || Math.abs(one - share) <= 1e-12, `${one} for ${share}`);
  // The same coupling stated twice leaves the question as it is and takes the whole program. A third coordinate that bears nothing keeps it open.
  const third = strengths.length > 2 ? strengths : [...strengths, gives(2, 1)];
  const both: number = shareTied(all, third, [coupling, coupling]);
  // The program ends where the square of the share is right to a billionth, so near 0 the share is right to its root alone.
  assert.ok(share === both || Math.abs(both - share) <= 1e-4, `${both} for ${share}`);
});
