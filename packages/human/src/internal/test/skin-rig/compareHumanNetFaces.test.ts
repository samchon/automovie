import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { compareHumanNetFaces } from "./compareHumanNetFaces";

interface ISkin {
  positions: Float64Array;
  normals: Float64Array;
}

test("a transfer can resolve and introduce reversals even when two faces share the same place", (): void => {
  const up: AutoMovieVector3Tuple = [0, 0, 1];
  const down: AutoMovieVector3Tuple = [0, 0, -1];
  const right: AutoMovieVector3Tuple = [1, 0, 0];
  const flat: AutoMovieVector3Tuple = [1, 0, 0];
  const reversed: AutoMovieVector3Tuple = [-1, 0, 0];
  // Each triangle runs from the origin to its own corner and back to the y axis.
  const skin = (corners: AutoMovieVector3Tuple[], normals: AutoMovieVector3Tuple[][]): ISkin => ({
    positions: Float64Array.from(corners.flatMap((corner) => [0, 0, 0, ...corner, 0, 1, 0])),
    normals: Float64Array.from(normals.flat(2)),
  });
  const out: AutoMovieVector3Tuple[] = [up, up, up];
  const source: ISkin = skin([reversed, reversed, flat, flat, flat, flat, flat], [out, out, out, out, out, out, out]);
  const target: ISkin = skin(
    // The fourth face collapses onto the y axis.
    [reversed, flat, reversed, [0, 2, 0], flat, [-1, 0, 1], [1, 0, 1]],
    // The last two faces lean left against two rightward normals. The
    // penultimate one also faces down. The last still faces partly up.
    [out, out, out, out, [down, up, down], [right, right, down], [right, right, up]],
  );
  const indices: Uint32Array = Uint32Array.from({ length: 21 }, (_, i) => i);
  const result: ReturnType<typeof compareHumanNetFaces> = compareHumanNetFaces(indices, source, target, [0, 3], [0, 6, 9, 12, 15, 18]);
  assert.deepEqual([result.kept, result.resolved, result.added], [1, 1, 5]);
  assert.deepEqual(result.changes, { positionsOnly: 2, normalsOnly: 1, either: 1, together: 1 });
  assert.ok(result.first && result.first.offset === 6);
  assert.deepEqual(result.first.vertices, [6, 7, 8]);
  assert.ok(result.first.before.every((dot) => dot > 0) && result.first.after.every((dot) => dot < 0));
  assert.ok(result.first.moved < 0 && result.first.rotated > 0);
});
