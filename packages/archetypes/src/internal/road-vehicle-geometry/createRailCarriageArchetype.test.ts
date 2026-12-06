import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { createRailCarriageArchetype } from "./createRailCarriageArchetype";

type Carriage = ReturnType<typeof createRailCarriageArchetype>;

/** The seat's height above the aisle floor, both read from their contacts. */
function seatAboveAisle(carriage: Carriage): number {
  return (
    carriage.affordance("seat").frame.translation.y -
    carriage.affordance("aisle").frame.translation.y
  );
}

function ids(carriage: Carriage): string[] {
  return carriage.affordances.map(
    (contact: IAutoMovieAffordance): string => contact.id,
  );
}

describe("createRailCarriageArchetype", (): void => {
  test("seats 0.45 m above the aisle without a seed", (): void => {
    const carriage: Carriage = createRailCarriageArchetype();
    assert.equal(carriage.dimensions.seatHeight, 0.45);
    assert.ok(Math.abs(seatAboveAisle(carriage) - 0.45) <= 1e-12);
  });

  test("keeps an authored height and id over the seed", (): void => {
    const carriage: Carriage = createRailCarriageArchetype(
      { id: "shuttle", seatHeight: 0.44 },
      31,
    );
    assert.equal(carriage.id, "shuttle");
    assert.equal(carriage.dimensions.seatHeight, 0.44);
    assert.ok(Math.abs(seatAboveAisle(carriage) - 0.44) <= 1e-12);
  });

  test("draws a repeatable seeded height inside the 17 to 19 inch band", (): void => {
    const heights: number[] = [31, 32, 33].map((seed: number): number => {
      const height: number | undefined = createRailCarriageArchetype({}, seed).dimensions.seatHeight;
      assert.ok(height !== undefined, `seed ${seed} draws a seat height`);
      return height;
    });
    for (const height of heights) {
      assert.ok(height >= 17 * AutoMovieArchetypeUnits.INCH);
      assert.ok(height <= 19 * AutoMovieArchetypeUnits.INCH);
    }
    assert.equal(createRailCarriageArchetype({}, 31).dimensions.seatHeight, heights[0]);
    assert.notEqual(heights[0], heights[1]);
  });

  test("publishes the same contacts for every seed", (): void => {
    assert.deepEqual(
      ids(createRailCarriageArchetype({}, 31)),
      ids(createRailCarriageArchetype()),
    );
  });

  test("refuses an authored height outside the band", (): void => {
    for (const seatHeight of [16 * AutoMovieArchetypeUnits.INCH, 0.5])
      assert.throws(
        (): unknown => createRailCarriageArchetype({ seatHeight }),
        (error: unknown): boolean =>
          error instanceof AutoMovieArchetypeRefusal && error.axis === "seatHeight",
      );
  });

  test("admits only a number as the seed", (): void => {
    // Compile-only: a second options bag cannot take the seed's place.
    function misuse(): void {
      // @ts-expect-error The seed is a number.
      createRailCarriageArchetype({}, { seatHeight: 0.44 });
    }
    assert.equal(typeof misuse, "function");
  });
});
