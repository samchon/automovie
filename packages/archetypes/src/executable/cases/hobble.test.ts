import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeHobble } from "../../models/animals/equine/AutoMovieArchetypeHobble";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";

/** A cannon's radius, metres. */
const CANNON: number = 0.03;

/** A fore hobble: a cuff round each cannon and a strap between them. */
describe("a fore hobble", (): void => {
  test("stands its cuffs the strap's length apart, the left one at +X", (): void => {
    const hobble = requireArchetypeFixture(
      AutoMovieArchetypeHobble.create(CANNON, { strap: 0.4 }),
    );
    // Each cuff is a ring of staves round its cannon.
    for (const [id, x] of [
      ["leftCuff", 0.2],
      ["rightCuff", -0.2],
    ] as const) {
      const staves = hobble.parts.filter((part) => part.id.startsWith(`${id}-`));
      assert.ok(staves.length > 0, `${id} is missing`);
      const middle: number =
        staves.reduce(
          (sum, part) => sum + part.transform!.translation.x,
          0,
        ) / staves.length;
      assert.ok(Math.abs(middle - x) <= 1e-9, `${id} at ${middle}`);
    }
  });

  test("takes its cannon with its fitting", (): void => {
    const saved = requireArchetypeFixture(
      AutoMovieArchetypeHobble.create({ cannon: CANNON, strap: 0.4 }),
    );
    const given = requireArchetypeFixture(
      AutoMovieArchetypeHobble.create(CANNON, { strap: 0.4 }),
    );
    assert.deepEqual(saved.parts, given.parts);
  });

  test("refuses a cannon that is not positive, naming it", (): void => {
    const refused = AutoMovieArchetypeHobble.create(0, { strap: 0.4 });
    assert.ok(!refused.success, "a cannon of no radius is admitted");
    assert.ok(refused.errors.some((issue) => issue.axis === "cannon"));
  });

  test("refuses a strap too short for the two cuffs round the cannons", (): void => {
    // Two cannons and the leather round each take up this much.
    const cuffs: number = 2 * (CANNON + 0.008);
    const refused = AutoMovieArchetypeHobble.create(CANNON, { strap: cuffs });
    assert.ok(!refused.success);
    assert.ok(refused.errors.some((issue) => /strap/.test(String(issue.axis))));
    assert.ok(
      AutoMovieArchetypeHobble.create(CANNON, { strap: cuffs + 0.01 }).success,
    );
  });
});
