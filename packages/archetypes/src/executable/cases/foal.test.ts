import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeFoal } from "../../models/animals/equine/AutoMovieArchetypeFoal";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { readArchetypeMeasure } from "./internal/readArchetypeMeasure";

/** The height of a foal of this age and mature size, read from its surfaces. */
function height(age: number, mature: number): number {
  const foal: AutoMovieArchetype = requireArchetypeFixture(
    AutoMovieArchetypeFoal.create({ age, mature }, 3),
  );
  return readArchetypeMeasure(foal, { type: "extent", along: "y" });
}

describe("a foal", (): void => {
  test("grows taller with age from birth to weaning", (): void => {
    const ages: number[] = [
      0,
      AutoMovieArchetypeFoal.WEANING / 4,
      AutoMovieArchetypeFoal.WEANING / 2,
      AutoMovieArchetypeFoal.WEANING,
    ];
    const heights: number[] = ages.map((age: number): number =>
      height(age, 1.5),
    );
    heights.slice(1).forEach((taller: number, index: number): void => {
      assert.ok(
        taller > heights[index]!,
        `age ${ages[index + 1]} stands ${taller} m, not above ${heights[index]} m`,
      );
    });
  });

  test("stands taller when its mature size is larger", (): void => {
    const age: number = AutoMovieArchetypeFoal.WEANING / 2;
    assert.ok(height(age, 1.6) > height(age, 1.4));
  });

  test("refuses an age outside birth to weaning and names the age", (): void => {
    for (const age of [-1, AutoMovieArchetypeFoal.WEANING + 1]) {
      const result = AutoMovieArchetypeFoal.create({ age }, 3);
      assert.equal(result.success, false, `age ${age} is accepted`);
      assert.ok(
        !result.success &&
          result.errors.some(
            (error) => error.axis === "age" || error.path.endsWith("age"),
          ),
        `age ${age}`,
      );
    }
  });
});
