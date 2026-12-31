import type { IAutoMovieRigSymmetry, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { nestStatedRig } from "./nestStatedRig";

const IDENTITY: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

/** The one symmetry of a nested model whose root is `base`, under names that tell their kind. */
function nest(parts: readonly IAutoMovieRigSymmetry.IPart[], preferred: readonly string[]): IAutoMovieRigSymmetry {
  const stated: IAutoMovieRigSymmetry = {
    id: "sides",
    map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
    parts,
    values: [],
    preferred,
  };
  return nestStatedRig(
    { stated: { symmetries: [stated] }, root: "base", rename: (id, kind) => `${kind}/${id}` },
    "carrier",
    IDENTITY,
    IDENTITY,
  ).symmetries![0]!;
}

test("a preferred id stands for what each of its pairs names, and for itself without one", (): void => {
  const nested: IAutoMovieRigSymmetry = nest(
    [
      { from: "left", to: "right" },
      { from: "hinge", to: "hinge", of: "coordinate" },
      { from: "tip", to: "toe", of: "end" },
      { from: "tip", to: "tap", of: "frame" },
    ],
    ["right", "hinge", "lone", "tip", "base"],
  );
  assert.deepEqual(nested.preferred, [
    "member/right", "member/hinge", "member/lone", "end/tip", "member/tip", "carrier",
  ]);
});

test("the pairs of a symmetry are read a fixed number of times however many ids are preferred", (): void => {
  for (const count of [64, 128]) {
    let reads: number = 0;
    const parts: IAutoMovieRigSymmetry.IPart[] = Array.from({ length: count }, (_, i) => ({
      get from(): string {
        ++reads;
        return `left${i}`;
      },
      to: `right${i}`,
    }));
    const nested: IAutoMovieRigSymmetry = nest(parts, Array.from({ length: count }, (_, i) => `right${i}`));
    assert.deepEqual(nested.preferred, Array.from({ length: count }, (_, i) => `member/right${i}`));
    // One pass gives the pairs their names and one indexes them. A search per id reads count^2 / 2.
    assert.ok(reads <= 8 * count, `${reads} reads for ${count} pairs`);
  }
});
