import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { declaredModelLimit } from "./internal/declaredModelLimit";
import { listArchetypeFamilies } from "./internal/listArchetypeFamilies";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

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
 * single published figure at zero, and a declared limit where it says, or
 * nowhere.
 */
function endOf(
  bound: number | string | null | undefined,
  published: number,
  excluded: boolean,
  outward: number,
  single: boolean,
): { taken: number; reported: number | null } {
  if (bound === undefined)
    return { taken: published, reported: single ? -published : published + outward };
  if (bound === null) return { taken: published + outward, reported: null };
  if (typeof bound === "string") return { taken: published, reported: null };
  return excluded
    ? { taken: published, reported: bound }
    : { taken: bound, reported: bound + outward };
}

describe("a model records a stated figure and reports one past its end", (): void => {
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
      endOf(limit?.minimum, minimum, open === "minimum" || open === "both", -margin, minimum === maximum),
      endOf(limit?.maximum, maximum, open === "maximum" || open === "both", margin, minimum === maximum),
    ];
    for (const { taken: figure } of ends) {
      const made = compiler.model.compile(
        family.create({ [dimension]: figure }, 1),
      );
      assert.ok(made.success);
      assert.equal(made.value.model.dimensions[dimension], figure);
    }
    // Past a published range the figure stands with a warning, past a limit with an error.
    const reported = ends.flatMap(({ reported: figure }) =>
      figure === null ? [] : [figure],
    );
    assert.ok(reported.length > 0);
    for (const figure of reported) {
      const faults = requireDrawnFaults(
        compiler.model.compile(family.create({ [dimension]: figure }, 1)),
        `${dimension} ${figure}`,
      );
      assert.ok(faults.some(({ segments }) => segments.includes(dimension)));
    }
  });
});
