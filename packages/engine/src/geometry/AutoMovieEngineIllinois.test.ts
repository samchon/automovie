import { AutoMovieEngineIllinois } from "@automovie/engine";
import type { IAutoMovieRootSearch } from "@automovie/interface";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("AutoMovieEngineIllinois retains the bracketing invariant and reports the actual endpoint or root", (): void => {
  function square(x: number): number {
    return x * x - 2;
  }

  for (const [a, b] of [
    [0, 2],
    [2, 0],
  ] satisfies [number, number][])
    assert(
      Math.abs(
        AutoMovieEngineIllinois.root(square, a, b, 1e-14, 100)! - Math.SQRT2,
      ) <= 1e-12,
      `[${a}, ${b}]`,
    );

  function steep(x: number): number {
    return Math.exp(x) - 2;
  }
  const root: number | null = AutoMovieEngineIllinois.root(
    steep,
    0,
    5,
    1e-12,
    20,
  );
  assert(
    root !== null &&
      Math.abs(steep(root)) <= 1e-12 &&
      Math.abs(root - Math.LN2) <= 1e-12,
    "stagnation",
  );

  assert.deepStrictEqual(
    [
      AutoMovieEngineIllinois.root(
        (x: number): number => x - 1,
        1,
        3,
        1e-12,
        10,
      ),
      AutoMovieEngineIllinois.root(
        (x: number): number => x - 3,
        1,
        3,
        1e-12,
        10,
      ),
      AutoMovieEngineIllinois.root(
        (x: number): number => x * x + 1,
        -1,
        1,
        1e-12,
        10,
      ),
      AutoMovieEngineIllinois.root(square, 0, 2, 1e-12, 0),
    ],
    [1, 3, null, 0],
    "ends",
  );

  const searched: IAutoMovieRootSearch = AutoMovieEngineIllinois.search(
    square,
    0,
    2,
    1e-14,
    100,
  );
  assert.deepStrictEqual(
    searched,
    {
    success: true,
    value: AutoMovieEngineIllinois.root(square, 0, 2, 1e-14, 100)!,
  },
    "search keeps the root's steps",
  );
  const asked: number[] = [];
  assert.deepStrictEqual(
    [
      AutoMovieEngineIllinois.search(
        (x: number): number | null => (x === 2 ? null : square(x)),
        0,
        2,
        1e-12,
        10,
      ),
      AutoMovieEngineIllinois.search(
        (x: number): number | null => {
          asked.push(x);
          return x === 0 || x === 2 ? square(x) : null;
        },
        0,
        2,
        1e-12,
        10,
      ),
      AutoMovieEngineIllinois.search(
        (x: number): number | null => x * x + 1,
        -1,
        1,
        1e-12,
        10,
      ),
    ],
    [
      { success: false, type: "evaluation", at: 2 },
      { success: false, type: "evaluation", at: 1 },
      { success: false, type: "bracket" },
    ],
    "unread arguments and same-sign ends",
  );
  assert.deepStrictEqual(
    asked,
    [0, 2, 1],
    "an unread argument stops the search",
  );
});
