import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { declaredModelLimit } from "./internal/declaredModelLimit";
import { listArchetypeFamilies } from "./internal/listArchetypeFamilies";

/**
 * Figures a model publishes in `dimensions`: a bow's draw force, a cannon's
 * shot, a reel's line per turn, a door's reference force and a pole's rating.
 * This holds the record and what the object can take only; what a motion does
 * with a figure is checked where it moves.
 */
const RECORDED: Readonly<Record<string, readonly string[]>> = {
  AutoMovieArchetypeBow: ["draw"],
  AutoMovieArchetypeCannon: ["ball"],
  AutoMovieArchetypeDoor: ["force"],
  AutoMovieArchetypeSpinningRod: ["retrieve"],
  AutoMovieArchetypeVaultingPole: ["rating"],
};

// The sweep names each kind of a family `<export>/<kind>`.
const CASES = Object.entries(listArchetypeFamilies()).flatMap(
  ([name, family]) =>
    (RECORDED[name.split("/")[0]!] ?? [])
      .filter((dimension: string) => dimension in family.BANDS)
      .map((dimension: string) => [name, dimension, family] as const),
);

/**
 * The end of what a figure may be. A published range ends at its own end, a
 * declared limit where it says, or nowhere.
 */
function endOf(
  bound: number | string | null | undefined,
  published: number,
  excluded: boolean,
  outward: number,
): { taken: number; refused: number | null } {
  if (bound === undefined)
    return { taken: published, refused: published + outward };
  if (bound === null) return { taken: published + outward, refused: null };
  if (typeof bound === "string") return { taken: published, refused: null };
  return excluded
    ? { taken: published, refused: bound }
    : { taken: bound, refused: bound + outward };
}

describe("a model records a stated figure and reports one its object cannot take", (): void => {
  test.each(CASES)("%s %s", (_name, dimension, family): void => {
    const { minimum, maximum } = family.BANDS[dimension]!;
    const limit = declaredModelLimit(
      family.create({ [dimension]: minimum }, 1).draw,
      dimension,
    );
    // A read figure's band is one value wide, so its margin comes from the value.
    const margin = (maximum - minimum || Math.abs(maximum)) / 1000;
    const { open } = limit ?? {};
    const ends = [
      endOf(limit?.minimum, minimum, open === "minimum" || open === "both", -margin),
      endOf(limit?.maximum, maximum, open === "maximum" || open === "both", margin),
    ];
    for (const { taken: figure } of ends) {
      const made = compiler.model.compile(
        family.create({ [dimension]: figure }, 1),
      );
      assert.ok(made.success);
      assert.equal(made.value.model.dimensions[dimension], figure);
    }
    const refused = ends.flatMap(({ refused: figure }) =>
      figure === null ? [] : [figure],
    );
    assert.ok(refused.length > 0);
    for (const figure of refused)
      assert.ok(
        !compiler.model.compile(family.create({ [dimension]: figure }, 1))
          .success,
      );
  });
});
