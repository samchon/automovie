import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanEyelidRule } from "../head/eyelid/humanEyelidRule";
import { registerHumanEye } from "./registerHumanEye";

const CENTRE: AutoMovieVector3Tuple = [0.09, 1.6, -0.03];

function pocket(radius: number): AutoMovieVector3Tuple[] {
  return ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const)
    .map(([x, y, z]) => [CENTRE[0] + radius * x, CENTRE[1] + radius * y, CENTRE[2] + radius * z]);
}

test("the globe is closed, faces outward and bulges at the cornea along the gaze", (): void => {
  const { positions, indices } = registerHumanEye(CENTRE, pocket(0.0125));
  const edges: Set<string> = new Set();
  let volume: number = 0;
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
    for (const [from, to] of [[a, b], [b, c], [c, a]]) edges.add(`${from},${to}`);
    const p = (v: number, k: number): number => positions[3 * v + k]! - CENTRE[k]!;
    volume += p(a, 0) * (p(b, 1) * p(c, 2) - p(b, 2) * p(c, 1)) +
      p(a, 1) * (p(b, 2) * p(c, 0) - p(b, 0) * p(c, 2)) + p(a, 2) * (p(b, 0) * p(c, 1) - p(b, 1) * p(c, 0));
  }
  assert.equal(edges.size, indices.length);
  for (const edge of edges) assert.ok(edges.has(edge.split(",").reverse().join(",")));
  assert.ok(volume > 0);
  const forward: number[] = positions.filter((_, i) => i % 3 === 0).map((x) => x - CENTRE[0]);
  assert.ok(Math.max(...forward) > -Math.min(...forward));
});

test("the globe fills its pocket up to the tear film at any size", (): void => {
  for (const radius of [0.009, 0.0125, 0.014]) {
    const { positions } = registerHumanEye(CENTRE, pocket(radius));
    let reach: number = 0;
    for (let i = 0; i < positions.length; i += 3)
      reach = Math.max(reach, Math.hypot(
        positions[i]! - CENTRE[0], positions[i + 1]! - CENTRE[1], positions[i + 2]! - CENTRE[2],
      ));
    // The apex of the cornea lies farthest from the centre, toward the first pocket point.
    assert.ok(Math.abs(radius - reach - humanEyelidRule.gap / 1000) < 1e-9);
  }
});

test("a joint on or outside the wall of its pocket is refused", (): void => {
  assert.throws(() => registerHumanEye(CENTRE, [CENTRE]), RangeError);
  assert.throws(() => registerHumanEye(CENTRE, []), RangeError);
});
