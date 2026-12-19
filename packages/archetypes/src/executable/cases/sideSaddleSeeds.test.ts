import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";

/**
 * A narrow horse's side saddle must still hang its leathers on its trunk. Seeds
 * 4, 5, 7 and 77 drew horses whose leathers missed it; 0 to 3 did not.
 */
for (const seed of [0, 1, 2, 3, 4, 5, 7, 77])
  test(`hangs both leathers of the side saddle at seed ${seed}`, (): void => {
    const horse = requireArchetypeFixture(
      AutoMovieArchetypeHorse.create({ tack: "sidesaddle" }, seed),
    );
    const parts: string[] = horse.parts.map(({ id }) => id);
    for (const leather of ["leather-left-fore", "leather-left-aft"])
      assert.ok(
        parts.some((part) => part.startsWith(`${leather}-`)),
        `${leather} is missing`,
      );
  });

test("builds a side-saddled horse at every seed from 0 to 99", (): void => {
  const refused: string[] = [];
  for (let seed: number = 0; seed < 100; ++seed) {
    const result = AutoMovieArchetypeHorse.create({ tack: "sidesaddle" }, seed);
    if (!result.success)
      refused.push(`${seed}: ${result.errors.map((e) => e.axis).join(", ")}`);
  }
  assert.deepEqual(refused, []);
});
