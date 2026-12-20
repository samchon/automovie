import type { IAutoMovieHumanEyelid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { registerHumanBodyEyes } from "./registerHumanBodyEyes";

test("a tighter globe chord refines both meridians and profile without coarsening the detail", (): void => {
  const lid: IAutoMovieHumanEyelid.IColumns = {
    name: "eye.right", columns: [], reaches: [], medial: 0, lateral: 0,
    globe: { centre: [0, 0, 0], forward: [1, 0, 0], up: [0, 1, 0], lateral: [0, 0, 1] },
  };
  const standard = registerHumanBodyEyes([lid], "reference")[0]!;
  const loose = registerHumanBodyEyes([lid], "reference", 1)[0]!;
  const fine = registerHumanBodyEyes([lid], "reference", 0.01)[0]!;
  assert.deepEqual(loose.indices, standard.indices);
  // The pole fan counts meridians. Each meridian contains one copy of each interior row.
  const meridians = (indices: readonly number[]): number =>
    indices.filter((index: number): boolean => index === 0).length;
  const before: number = meridians(standard.indices);
  const after: number = meridians(fine.indices);
  assert.ok(after > before);
  assert.ok((fine.positions.length / 3 - 2) / after > (standard.positions.length / 3 - 2) / before);
  assert.throws(() => registerHumanBodyEyes([lid], "master", Number.MIN_VALUE), RangeError);
});
