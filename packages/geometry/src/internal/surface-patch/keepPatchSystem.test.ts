import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPatchTerm } from "./IPatchTerm";
import { keepPatchSystem } from "./keepPatchSystem";

/** Unknowns on a line, more than two dense blocks of them. */
const COUNT: number = 40;
const PLACES: number[] = Array.from({ length: COUNT }, (_, i) => [
  i,
  0,
  0,
]).flat();

/** A chain of springs of one stiffness, each unknown held to the ground. */
function chain(stiffness: number, ground: number): IPatchTerm["rows"] {
  return Array.from(
    { length: COUNT },
    (_, i) =>
      new Map(
        [i - 1, i, i + 1]
          .filter((j) => j >= 0 && j < COUNT)
          .map((j) => {
            const ends: number = i === 0 || i === COUNT - 1 ? 1 : 2;
            return [j, i === j ? ground + ends * stiffness : -stiffness];
          }),
      ),
  );
}

/** Product of a sum of matrices with a vector. */
function multiply(terms: readonly IPatchTerm[], x: Float64Array): Float64Array {
  return x.map((_, i) =>
    terms.reduce(
      (sum, { rows, weight }) =>
        [...rows[i]!].reduce((s, [j, value]) => s + weight * value * x[j]!, sum),
      0,
    ),
  );
}

describe("keepPatchSystem", () => {
  test("solves every damping of one matrix by one elimination", () => {
    const system = keepPatchSystem();
    const wanted: Float64Array = Float64Array.from(
      { length: COUNT },
      (_, i) => 1 + (i % 7),
    );
    const first = system([{ rows: chain(1, 1), weight: 1 }], PLACES);
    for (const damping of [0, 1, 4, 16]) {
      const terms: IPatchTerm[] = [
        { rows: chain(1, 1), weight: 1 },
        { rows: chain(3, 0), weight: damping },
      ];
      const kept = system(terms, PLACES);
      assert.equal(kept, first);
      const found: Float64Array = kept.factor(terms)!(multiply(terms, wanted));
      // The condition is at most 1 + 4 (1 + 3 * 16), about 200.
      found.forEach((x, i) =>
        assert.ok(Math.abs(x - wanted[i]!) < 1e-12, `${x} at ${i}`),
      );
    }
  });

  test("prepares anew for an entry that the last elimination lacks", () => {
    const system = keepPatchSystem();
    const first = system([{ rows: chain(1, 1), weight: 1 }], PLACES);
    const closed: Map<number, number>[] = chain(1, 2).map((row) => new Map(row));
    closed[0]!.set(COUNT - 1, -1);
    closed[COUNT - 1]!.set(0, -1);
    const terms: IPatchTerm[] = [{ rows: closed, weight: 1 }];
    const other = system(terms, PLACES);
    assert.notEqual(other, first);
    const wanted: Float64Array = new Float64Array(COUNT).fill(1);
    other
      .factor(terms)!(multiply(terms, wanted))
      .forEach((x) => assert.ok(Math.abs(x - 1) < 1e-12));
  });

  test("refuses a matrix that is not positive definite", () => {
    const terms: IPatchTerm[] = [{ rows: chain(1, 1), weight: -1 }];
    assert.equal(keepPatchSystem()(terms, PLACES).factor(terms), null);
  });
});
