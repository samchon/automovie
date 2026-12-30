import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareInterpolateCoupling } from "./prepareInterpolateCoupling";

describe("prepareInterpolateCoupling", (): void => {
  const f = prepareInterpolateCoupling([0, 10, 30], [0, 20, 10]);

  test("passes through each knot", (): void => {
    assert.equal(f(0), 0);
    assert.equal(f(10), 20);
    assert.equal(f(30), 10);
  });

  test("interpolates linearly inside each interval", (): void => {
    assert.equal(f(5), 10);
    assert.equal(f(20), 15);
    assert.equal(f(25), 12.5);
  });

  test("holds the end ordinates outside the abscissae", (): void => {
    assert.equal(f(-100), 0);
    assert.equal(f(1e9), 10);
  });

  test("constant-folds 2/3/4-knot tables and binary-searches larger tables without re-reading source arrays", (): void => {
    const reference = (xs: readonly number[], ys: readonly number[], x: number): number => {
      if (x <= xs[0]!) return ys[0]!;
      if (x >= xs[xs.length - 1]!) return ys[ys.length - 1]!;
      for (let i: number = 1; i < xs.length; ++i) {
        if (x === xs[i]) return ys[i]!;
        if (x < xs[i]!) {
          const u: number = (x - xs[i - 1]!) / (xs[i]! - xs[i - 1]!);
          return ys[i - 1]! + (ys[i]! - ys[i - 1]!) * u;
        }
      }
      return ys[ys.length - 1]!;
    };

    const cases: readonly { readonly xs: readonly number[]; readonly ys: readonly number[] }[] = [
      { xs: [0, 10], ys: [5, 25] },
      { xs: [-2, 0, 4], ys: [1, -3, 9] },
      { xs: [-2, -1, 1, 2], ys: [0, 1, 1, 0] },
      { xs: [-5, -2, -1, 0, 1.5, 3, 7, 12], ys: [2, -1, 4, 0, 3, 3, -2, 8] },
    ];
    for (const { xs, ys } of cases) {
      let postPrepReads: number = 0;
      let armed: boolean = false;
      const watchArray = (arr: readonly number[]): readonly number[] =>
        new Proxy(arr, {
          get(target, prop, receiver) {
            if (armed) ++postPrepReads;
            return Reflect.get(target, prop, receiver);
          },
        });
      const interp = prepareInterpolateCoupling(watchArray(xs), watchArray(ys));
      armed = true;
      const probes: number[] = [
        xs[0]! - 3,
        ...xs,
        ...xs.slice(1).map((v, i) => 0.5 * (xs[i]! + v)),
        ...xs.slice(1).map((v, i) => xs[i]! + 0.25 * (v - xs[i]!)),
        xs[xs.length - 1]! + 5,
      ];
      for (const x of probes) {
        assert.equal(interp(x), reference(xs, ys, x));
      }
      assert.equal(postPrepReads, 0, `expected 0 source array reads after preparation for n=${xs.length}`);
    }
  });
});
