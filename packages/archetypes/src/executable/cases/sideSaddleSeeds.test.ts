import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeHorse } from "../../animals/equine/AutoMovieArchetypeHorse";

/** A narrow horse's side saddle must still hang its leathers on its trunk. */
test("builds a side-saddled horse at every seed from 0 to 99", (): void => {
  const refused: string[] = [];
  for (let seed: number = 0; seed < 100; ++seed) {
    const result = AutoMovieArchetypeHorse.create({ tack: "sidesaddle" }, seed);
    if (!result.success)
      refused.push(`${seed}: ${result.errors.map((e) => e.axis).join(", ")}`);
  }
  assert.deepEqual(refused, []);
});
