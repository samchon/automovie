import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeJellyfish } from "../../models/animals/aquatic/AutoMovieArchetypeJellyfish";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";

test("draws the oral arms inside their original reach while the bell contracts", () => {
  const pair = assertDetailSelection((options) => AutoMovieArchetypeJellyfish.create({
    ...AutoMovieArchetypeJellyfish.REFERENCE, ...options,
  }, 7), "mouthArm1", [{ contraction: [1] }]);
  assert.deepEqual([...pair.drawn].sort(), [1, 2, 3, 4].flatMap((arm) =>
    ["", "Link2", "Link3"].map((link) => `mouthArm${arm}${link}`)).sort());
  // The mesh reader only places rigid parts. Compare every bell vertex, its frame and
  // its displacement at full contraction directly on the two publications.
  const bell = pair.base.filter(({ name }) => name === "bell");
  assert.deepEqual(pair.detailed.filter(({ name }) => name === "bell"), bell);
  assert.ok(bell.length > 0);
  for (const { geometry } of bell) {
    assert.ok(geometry.type === "mesh");
    const { positions, targets } = geometry.mesh;
    assert.equal(targets?.length, 1);
    const delta = targets![0]!.positions;
    assert.equal(delta.length, positions.length);
    assert.ok(delta.some((d) => d !== 0));
  }
});
