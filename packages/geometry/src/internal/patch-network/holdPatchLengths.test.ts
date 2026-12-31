import assert from "node:assert/strict";
import { test } from "vitest";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { holdPatchLengths } from "./holdPatchLengths";

/** Length of a path of straight chords in metres. */
function pathLength(points: readonly number[][], path: readonly number[]): number {
  let total: number = 0;
  for (let i: number = 1; i < path.length; ++i) {
    const a: number[] = points[path[i - 1]!]!;
    const b: number[] = points[path[i]!]!;
    total += hypotBinary64(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
  }
  return total;
}

test("two bent paths through one vertex reach both lengths within a nanometre", () => {
  // Moving the common vertex changes both lengths, so neither path can be solved by itself.
  const points: number[][] = [[0, 0, 0], [0.4, 0.3, 0.1], [1.0, 0.1, 0], [0.2, -0.5, 0.2], [0.8, 0.7, -0.1]];
  const paths: number[][] = [[0, 1, 2], [3, 1, 4]];
  const metres: number[] = [1.4, 1.6];
  for (const [i, path] of paths.entries()) assert.ok(Math.abs(pathLength(points, path) - metres[i]!) > 0.1);
  assert.equal(holdPatchLengths(points, paths, metres), -1);
  for (const [i, path] of paths.entries()) assert.ok(Math.abs(pathLength(points, path) - metres[i]!) <= 1e-9);
});
