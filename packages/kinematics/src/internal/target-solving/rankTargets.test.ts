import type { IAutoMovieResolvedReads } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { rankTargets } from "./rankTargets";

test("earlier, later and simultaneous readings belong to the same inner point", () => {
  const statements: IAutoMovieResolvedReads["statements"] = [[0], [1], [0, 1], [0], []].map((coordinates) => ({
    may: [{ body: 0, root: coordinates.length === 0, coordinates: Int32Array.from(coordinates) }],
    world: false, ends: [], unknowns: [], values: [],
    reads: new Int32Array(), moves: new Int32Array(), changes: new Int32Array(),
    statements: new Int32Array(), loose: new Int32Array(), masses: new Int32Array(), carried: new Int32Array(),
  }));
  const at = (second: number, ...rows: number[]) => ({ second, statements: rows });
  assert.deepEqual(rankTargets({ statements }, [at(0, 0), at(1, 2), at(2, 1)]), [0, 0, 0]);
  assert.deepEqual(rankTargets({ statements }, [at(0, 0), at(1, 2, 1), at(2, 3)]), [0, 1, 0]);
  assert.deepEqual(rankTargets({ statements }, [at(0, 0), at(1, 2, 0), at(2, 3)]), [0, 0, 0]);
  assert.deepEqual(rankTargets({ statements }, [at(0, 4), at(1, 2), at(2, 4)]), [0, 0, 0]);
});
