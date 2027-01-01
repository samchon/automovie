import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRootSearch } from "@automovie/interface";

import { foldRootSearch } from "./bracketedSearch/foldRootSearch";
import { searchIllinoisRoot } from "./searchIllinoisRoot";

function square(x: number): number {
  return x * x - 2;
}

describe("searchIllinoisRoot", () => {
  test("reads the arguments of the bracketed search step for step", () => {
    // The residual stops only at an exact zero here, and the width below any
    // bracket that can be reached.
    const cases: Array<[string, (x: number) => number, number, number]> = [
      ["x^3 - 0.3", (x: number): number => x ** 3 - 0.3, 0, 1],
      ["e^(5x) - 2", (x: number): number => Math.exp(5 * x) - 2, 0, 1],
      ["tanh(8(x - 0.8))", (x: number): number => Math.tanh(8 * (x - 0.8)), 0, 1],
    ];
    const steps: number = 6;
    for (const [name, f, a, b] of cases) {
      const searched: number[] = [];
      searchIllinoisRoot(
        (x: number): number => {
          searched.push(x);
          return f(x);
        },
        a,
        b,
        0,
        steps,
      );
      const folded: number[] = [];
      foldRootSearch<null>(
        (x: number): readonly [number, null] => {
          folded.push(x);
          return [f(x), null];
        },
        null,
        a,
        b,
        Number.MIN_VALUE,
        steps,
      );
      assert.deepStrictEqual(searched, folded, name);
    }
  });

  test("finds sqrt 2 from either bracket order and e^x - 2's root past stagnation", () => {
    for (const [a, b] of [
      [0, 2],
      [2, 0],
    ] satisfies [number, number][]) {
      const found: IAutoMovieRootSearch = searchIllinoisRoot(square, a, b, 1e-14, 100);
      assert.ok(
        found.success && typeof found.value === "number" && Math.abs(found.value - Math.SQRT2) <= 1e-12,
        `[${a}, ${b}]`,
      );
    }
    const steep = (x: number): number => Math.exp(x) - 2;
    const found: IAutoMovieRootSearch = searchIllinoisRoot(steep, 0, 5, 1e-12, 20);
    assert.ok(
      found.success && typeof found.value === "number" &&
        Math.abs(steep(found.value)) <= 1e-12 &&
        Math.abs(found.value - Math.LN2) <= 1e-12,
      "stagnation",
    );
  });

  test("returns a zero end itself and tells the whole bracket after no step", () => {
    assert.deepStrictEqual(
      [
        searchIllinoisRoot((x: number): number => x - 1, 1, 3, 1e-12, 10),
        searchIllinoisRoot((x: number): number => x - 3, 1, 3, 1e-12, 10),
      ],
      [
        { success: true, value: 1 },
        { success: true, value: 3 },
      ],
    );
    assert.deepStrictEqual(
      searchIllinoisRoot(square, 0, 2, 1e-12, 0).value,
      { type: "limit", at: 2, low: 0, high: 2 },
    );
  });

  test("reads the second end only when the first misses the tolerance", () => {
    // The function cannot be read at 3, which a search that has its root at 1 never asks for.
    for (const [root, expected] of [[1, [1]], [2, [1, 3]]] as const) {
      const asked: number[] = [];
      const result: IAutoMovieRootSearch = searchIllinoisRoot(
        (x: number): number | null => {
          asked.push(x);
          return x === 3 ? null : x - root + 1e-13;
        },
        1,
        3,
        1e-12,
        10,
      );
      assert.deepStrictEqual(asked, expected);
      assert.equal(result.success, root === 1);
      if (result.success) assert.equal(result.value, 1);
    }
  });

  test("reports the root and its termination independently, refusing outside the admitted tolerance domain", () => {
    const evaluated: number[] = [];
    const found = searchIllinoisRoot(
      (x: number): number => {
        evaluated.push(x);
        return x * x - 2;
      },
      0,
      2,
      1e-12,
      100,
    );
    assert.equal(found.success, true);
    if (found.success) {
      assert.ok(Math.abs(found.value - Math.SQRT2) <= 1e-12);
      // Success ends at the first evaluated argument whose residual meets the tolerance.
      let firstMet: number = -1;
      for (let i = 0; i < evaluated.length; ++i)
        if (Math.abs(evaluated[i]! * evaluated[i]! - 2) <= 1e-12) {
          firstMet = i;
          break;
        }
      assert.ok(firstMet >= 0);
      assert.equal(evaluated[firstMet], found.value);
      assert.equal(firstMet, evaluated.length - 1, "success ends at the first qualifying evaluation");
      for (let i = 0; i < firstMet; ++i)
        assert.ok(Math.abs(evaluated[i]! * evaluated[i]! - 2) > 1e-12, `earlier residual at ${evaluated[i]}`);
    }
    // Admitted domain: negative limits are refused by a direct comparison; NaN keeps
    // its IEEE behavior and +Infinity accepts the first finite reading.
    assert.throws(
      () => searchIllinoisRoot((x: number): number => x * x - 2, 0, 2, -1, 3),
      /nonnegative tolerance/,
    );
    const nanLimit = searchIllinoisRoot((x: number): number => x * x - 2, 0, 2, Number.NaN, 3);
    assert.equal(nanLimit.success, false);
    if (!nanLimit.success) assert.equal(nanLimit.value.type, "limit");
    const infiniteAsked: number[] = [];
    const infinite = searchIllinoisRoot(
      (x: number): number => {
        infiniteAsked.push(x);
        return x * x - 2;
      },
      0,
      2,
      Number.POSITIVE_INFINITY,
      10,
    );
    assert.deepEqual(infinite, { success: true, value: 0 });
    assert.deepEqual(infiniteAsked, [0], "infinite limit does not read the second end");
    // Valid positive tolerance can exhaust its iteration limit with the same three steps.
    const exhausted = searchIllinoisRoot((x: number): number => x * x - 2, 0, 2, 1e-12, 3);
    assert.equal(exhausted.success, false);
    if (!exhausted.success) {
      assert.equal(exhausted.value.type, "limit");
      assert.equal(exhausted.errors[0]!.kind, "coverage");
    }
    // Zero tolerance admits exact roots only.
    assert.deepEqual(searchIllinoisRoot((x: number): number => x - 1, 0, 2, 0, 10), { success: true, value: 1 });
    // Reversed bracket and endpoint root keep distinct causes.
    const reversed = searchIllinoisRoot((x: number): number => x * x - 2, 2, 0, 1e-12, 100);
    assert.equal(reversed.success, true);
    if (reversed.success) assert.ok(Math.abs(reversed.value - Math.SQRT2) <= 1e-12);
    const endpoint = searchIllinoisRoot((x: number): number => x - 1, 1, 3, 1e-12, 10);
    assert.deepEqual(endpoint, { success: true, value: 1 });
  });

  test("refuses same-sign ends and stops at the first unread argument", () => {
    const asked: number[] = [];
    const refused: IAutoMovieRootSearch[] = [
        searchIllinoisRoot(
          (x: number): number | null => (x === 2 ? null : square(x)),
          0,
          2,
          1e-12,
          10,
        ),
        searchIllinoisRoot(
          (x: number): number | null => {
            asked.push(x);
            return x === 0 || x === 2 ? square(x) : null;
          },
          0,
          2,
          1e-12,
          10,
        ),
        searchIllinoisRoot((x: number): number => x * x + 1, -1, 1, 1e-12, 10),
    ];
    assert.deepStrictEqual(
      refused.map((result) => {
        assert.ok(!result.success);
        assert.equal(result.errors.length, 1);
        return result.value;
      }),
      [
        { type: "evaluation", at: 2 },
        { type: "evaluation", at: 1 },
        { type: "bracket" },
      ],
    );
    // The first chord of x^2 - 2 over [0, 2] is (0 * 2 - 2 * -2) / (2 + 2) = 1.
    assert.deepStrictEqual(asked, [0, 2, 1]);
  });
});

test("adjacent endpoints do not establish a residual", () => {
  const seen: number[] = [];
  const step = (x: number): number => {
    seen.push(x);
    return x === 0 ? -2 : 1;
  };
  const answer = searchIllinoisRoot(step, 0, Number.MIN_VALUE, 0, 8);
  assert.equal(answer.success, false);
  assert.equal(answer.value.type, "limit");
  assert.deepEqual(seen, [0, Number.MIN_VALUE]);
  assert.deepEqual(searchIllinoisRoot(step, 0, Number.MIN_VALUE, 1, 8),
    { success: true, value: Number.MIN_VALUE });
});
