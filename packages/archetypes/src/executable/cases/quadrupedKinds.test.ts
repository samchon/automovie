import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeQuadruped } from "../../models/animals/domestic/AutoMovieArchetypeQuadruped";

/**
 * A dog, an ox and a camel state their mass; every other kind builds from its
 * name alone.
 */
const MASSES: Partial<Record<AutoMovieArchetypeQuadruped.Kind, number>> = {
  dog: 23,
  ox: 300,
  camel: 450,
};

function params(
  kind: AutoMovieArchetypeQuadruped.Kind,
): AutoMovieArchetypeQuadruped.IParams {
  const mass: number | undefined = MASSES[kind];
  return (
    mass === undefined ? { kind } : { kind, mass }
  ) as AutoMovieArchetypeQuadruped.IParams;
}

describe("a four-legged animal of any kind", (): void => {
  for (const kind of AutoMovieArchetypeQuadruped.KINDS)
    test(`builds a ${kind} of its own kind`, (): void => {
      const result = AutoMovieArchetypeQuadruped.create(params(kind), 3);
      assert.ok(
        result.success,
        result.success
          ? ""
          : result.errors.map(({ reason }) => reason).join("\n"),
      );
      assert.equal(result.value.archetype, kind);
    });
});
