import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { declaredModelLimit } from "./internal/declaredModelLimit";
import { listArchetypeFamilies } from "./internal/listArchetypeFamilies";

/**
 * Figures a model publishes in `dimensions`: a bow's draw force, a cannon's
 * shot, a throwing arm's beam, box and stone, a reel's line per turn, a door's
 * reference force and an equid's stride tempo. This holds the record and its
 * band only; what a motion does with a figure is checked where it moves.
 */
const RECORDED: Readonly<Record<string, readonly string[]>> = {
  AutoMovieArchetypeBow: ["draw"],
  AutoMovieArchetypeCannon: ["ball"],
  AutoMovieArchetypeDonkey: ["tempo"],
  AutoMovieArchetypeDoor: ["force"],
  AutoMovieArchetypeHorse: ["tempo"],
  AutoMovieArchetypeMule: ["tempo"],
  AutoMovieArchetypePony: ["tempo"],
  AutoMovieArchetypeSiegeEngine: ["armMass", "counterweight", "projectile"],
  AutoMovieArchetypeSpinningRod: ["retrieve"],
  AutoMovieArchetypeTrebuchet: ["armMass", "counterweight", "projectile"],
  AutoMovieArchetypeVaultingPole: ["rating"],
};

// The sweep names each kind of a family `<export>/<kind>`.
const CASES = Object.entries(listArchetypeFamilies()).flatMap(
  ([name, family]) =>
    (RECORDED[name.split("/")[0]!] ?? [])
      .filter((dimension: string) => dimension in family.BANDS)
      .map((dimension: string) => [name, dimension, family] as const),
);

describe("a model records a stated figure and refuses one outside its band", (): void => {
  test.each(CASES)("%s %s", (_name, dimension, family): void => {
    const { minimum, maximum } = family.BANDS[dimension]!;
    const limit = declaredModelLimit(
      family.create({ [dimension]: minimum }, 1).draw,
      dimension,
    );
    const low: number = typeof limit?.minimum === "number" ? limit.minimum : minimum;
    const high: number = typeof limit?.maximum === "number" ? limit.maximum : maximum;
    for (const figure of [low, high]) {
      const made = compiler.model.compile(
        family.create({ [dimension]: figure }, 1),
      );
      assert.ok(made.success);
      assert.equal(made.value.model.dimensions[dimension], figure);
    }
    // A read figure's band is one value wide, so its margin comes from the value.
    const margin = (high - low || Math.abs(high)) / 1000;
    for (const figure of [low - margin, high + margin])
      assert.ok(
        !compiler.model.compile(family.create({ [dimension]: figure }, 1))
          .success,
      );
  });
});
