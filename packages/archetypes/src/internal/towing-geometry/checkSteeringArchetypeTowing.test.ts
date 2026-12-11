import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { checkSteeringArchetypeTowing } from "./checkSteeringArchetypeTowing";
import type { IArchetypeTowingFront } from "./IArchetypeTowingFront";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

// A heading whose two links part by the given degrees at each knot.
function heading(times: readonly number[], degrees: readonly number[]) {
  return {
    times,
    at: (t: number) => {
      const k = times.indexOf(t);
      return { x: [(degrees[k]! * Math.PI) / 180, 0], q: null };
    },
  };
}

describe("checkSteeringArchetypeTowing", (): void => {
  const wagon = requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "wagon" }));
  const lock = wagon.affordance("frontAxle").travel!;
  const front: IArchetypeTowingFront<AutoMovieArchetypeCart.Affordance> = {
    pivot: wagon.affordance("frontAxle").frame.translation,
    turn: "frontAxle",
  };

  test("admits a heading that keeps the front axle within its lock at every knot", (): void => {
    checkSteeringArchetypeTowing(wagon, front, heading([0, 0.5, 1], [0, lock / 2, -(lock - 1)]));
  });

  test("refuses the heading at the knot that turns the axle furthest past its lock", (): void => {
    const most = lock + 6;
    // The steepest knot is an irregular one, off any fixed step.
    assert.throws(
      () => checkSteeringArchetypeTowing(wagon, front, heading([0, 0.25, 0.3, 1], [0, lock - 1, -most, lock + 2])),
      (error: unknown) =>
        error instanceof AutoMovieArchetypeRefusal &&
        error.archetype === wagon.archetype &&
        error.axis === "front" &&
        Math.abs((error.value as number) - most) < 1e-9 &&
        JSON.stringify(error.feasible) === JSON.stringify({ kind: "range", minimum: 0, maximum: lock, unit: "degrees" }),
    );
  });

  test("checks nothing without a turning front axle", (): void => {
    checkSteeringArchetypeTowing(wagon, null, heading([0, 1], [0, 170]));
  });
});
