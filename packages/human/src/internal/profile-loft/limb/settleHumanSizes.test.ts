import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { settleHumanSizes } from "./settleHumanSizes";
import { tightenHumanRib } from "./tightenHumanRib";

const near = (actual: readonly number[], expected: readonly number[]): void =>
  assert.ok(actual.every((one, i) => Math.abs(one - expected[i]!) < 1e-3), `${actual.join(", ")} for ${expected.join(", ")}`);

/** Half axes of a box with a tape round it and a diagonal: both sizes answer both. */
const box = ([wide, deep]: readonly number[]): readonly [round: number, across: number] => [4 * (wide! + deep!), 2 * Math.sqrt(wide! * wide! + deep! * deep!)];

describe("sizes that are found together", (): void => {
  test("an active Jacobian takes one coupled trial without axis probes", () => {
    const calls: number[][] = [];
    const solve = (rate: boolean) => settleHumanSizes((values) => {
      calls.push([...values]);
      const [x, y] = values;
      return [2 * x! + y! - 4, x! + 3 * y! - 7];
    }, [0, 0], [[-5, 5], [-5, 5]], 1, undefined, () => rate ? [[2, 1], [1, 3]] : undefined);
    const analytic = solve(true);
    assert.equal(calls.length, 2);
    near(analytic, [1, 2]);
    calls.length = 0;
    near(solve(false), analytic);
    assert.equal(calls.length, 4);
  });
  test("only a rib with both a free corner and a lateral target probes its squareness", () => {
    const costs = [16, 32].map((n) => {
      let idle = 0;
      let active = 0;
      let reads = 0;
      for (let i = 0; i < n; ++i) {
        const goal = 80 + i;
        for (const room of [0, 0.2, 0]) {
          const held = room / 2;
          const [radius, corners] = tightenHumanRib((size, relief) => {
            ++reads;
            if (relief !== held) ++idle;
            return [2 * (size - goal) + 100 * (relief - held), room ? -Infinity : size - goal];
          }, goal + 1, held, room, 0.001, 0.01);
          assert.equal(corners, held);
          assert.ok(Math.abs(radius - goal) < 1e-9);
        }
        // The side fixes the radius, then the remaining tape fixes
        // a corner inside an interval narrower than the usual probe.
        const start = i % 2 ? 0.00005 : 0;
        const [radius, corners] = tightenHumanRib((size, relief) => {
          assert.ok(relief >= 0 && relief <= 0.00005);
          if (size === goal + 1 && relief !== start) ++active;
          return [2 * (size - goal) + 100 * (relief - 0.00003), size - goal];
        }, goal + 1, start, 0.00005, 0.001, 0.01);
        assert.ok(Math.abs(radius - goal) < 1e-9 && Math.abs(corners - 0.00003) < 1e-12);
      }
      // Each radius alone needs the original, the derivative and the result.
      return [idle, active, reads];
    });
    assert.deepEqual(costs, [[0, 16, 144], [0, 32, 288]]);
  });

  test("Keep size probes feasible and skip unchanged zero descent trials", () => {
    const counts = [16, 32].map((n) => {
      let outside = 0;
      let stationary = 0;
      let missed = 0;
      for (let i = 0; i < n; ++i) {
        const from = [0, 0.005, 0.0025, 0][i % 4]!;
        const [fit] = settleHumanSizes(([x]) => {
          if (!(x! >= 0 && x! <= 0.005)) {
            ++outside;
            return [Infinity];
          }
          return [x! - 0.003];
        }, [from], [[0, 0.005]]);
        if (!(Math.abs(fit! - 0.003) < 1e-8)) ++missed;
        const rest = settleHumanSizes(([x]) => {
          ++stationary;
          return [x!, 1];
        }, [0], [[-1, 1]]);
        assert.deepEqual(rest, [0]);
        // At the origin the two x derivatives cancel in the gradient.
        // The mixed product still carries x to -1 when y moves to 2.
        near(settleHumanSizes(([x, y]) => [x! + y! - 1, x! + 1],
          [0, 0], [[-2, 2], [-3, 3]]), [-1, 2]);
      }
      return [outside, missed, stationary];
    });
    assert.deepEqual(counts, [[0, 0, 32], [0, 0, 64]]);
  });

  test("checks settleHumanSizes against an independent control with fixed and released coordinates", () => {
    const counts = [4, 8].map((n) => {
      let reads = 0;
      let outside = 0;
      let empty = 0;
      // Array methods preserve the input species. A zero-length selection
      // is needed at most once, with no further rows or damping vectors.
      class Sizes extends Array<number> {
        constructor(...values: number[]) {
          super(...values);
          if (this.length === 0) ++empty;
        }
      }
      const start = new Sizes(...Array.from({ length: n }, (_, i) => 10 + i));
      const locked = Array.from(start, (value) => [value, value] as const);
      const same = settleHumanSizes((sizes) => {
        ++reads;
        if (sizes.some((value, i) => value !== start[i])) ++outside;
        return [5];
      }, start, locked);
      assert.deepEqual([...same], [...start]);
      const flat = settleHumanSizes(() => [5], start, Array.from(start, () => [0, 30] as const));
      assert.deepEqual([...flat], [...start]);
      const redundant = Math.max(0, empty - 2);
      const shift = (index: number) => settleHumanSizes((sizes) => {
        if (sizes.some((value, i) => i !== index && value !== start[i])) ++outside;
        return [sizes[index]! - 24];
      }, start, locked.map((pair, i) => i === index ? [0, 30] as const : pair));
      for (const index of [0, n - 1, 0])
        near(shift(index), start.map((size, i) => i === index ? 24 : size));
      return [reads, outside, redundant];
    });
    assert.deepEqual(counts, [[1, 0, 0], [1, 0, 0]]);
  });

  test("checks settleHumanSizes against a diagonal Jacobian without forming the unused Gram triangle", () => {
    const work = [4, 8].map((n) => {
      let reads = 0;
      let calls = 0;
      // Count reads of the derivative columns formed from the probe residuals.
      class Residuals extends Array<number> {
        public override map<T>(read: (value: number, index: number, array: number[]) => T, context?: unknown): T[] {
          return new Proxy(super.map(read, context), {
            get(target, key, receiver) {
              if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
              return Reflect.get(target, key, receiver);
            },
          });
        }
      }
      const start = Array.from({ length: n }, (_, i) => 10 + i);
      const answer = settleHumanSizes((sizes) => {
        const left = sizes.map((one) => one - 24);
        ++calls;
        return calls > 1 && calls <= n + 1 ? new Residuals(...left) : left;
      }, start, start.map(() => [0, 30] as const), 1);
      near(answer, start.map(() => 24));
      assert.ok(calls > 1 && calls <= n + 2);
      // One projection per column, through the first nonzero entry for
      // the free set, then two columns per lower triangular product.
      const triangle = n * (n + 1) / 2;
      return Math.max(0, reads - n * n - triangle - 2 * n * triangle);
    });
    assert.deepEqual(work, [0, 0]);
  });

  test("following a curved constraint uses the same allowance of probes and trials", () => {
    // The two readings meet at (3, 4) on a circle of radius 5.
    let readings = 0;
    const sizes = settleHumanSizes(([x, y]) => {
      ++readings;
      return [x! * x! + y! * y! - 25, x! - 3];
    }, [4, 3], [[0, 5], [0, 5]], 6);
    near(sizes, [3, 4]);
    // One initial reading, two partial derivatives per step and at most ten proposals per step.
    assert.ok(readings <= 1 + 6 * (2 + 10), `${readings} readings`);
  });

  test("meet two lengths that each of them changes", (): void => {
    near(settleHumanSizes((sizes) => box(sizes).map((one, i) => one - [560, 200][i]!), [120, 60], [[1, 300], [1, 300]]), [80, 60]);
  });

  test("share out what no sizes meet, by the weight of each miss", (): void => {
    // One length is asked to be 100 and 110. The first counts three times as much, so its square counts nine times.
    near(settleHumanSizes(([size]) => [3 * (size! - 100), size! - 110], [50], [[0, 200]]), [101]);
  });

  test("come to rest where a curved miss remains, without swinging about it", (): void => {
    // The second miss bends, so each full step passes the least at 0 and lands four fifths as far beyond it. Six of them leave 2.6 of the 10.
    const [size] = settleHumanSizes(([one]) => {
      const x: number = one! / 100;
      return [x + 1, -0.8 * x * x + x - 1];
    }, [-10], [[-100, 100]], 6);
    assert.ok(Math.abs(size!) < 0.03, `${size}`);
  });

  test("leave the others their best beside one that stands at its bound", (): void => {
    near(settleHumanSizes(([one, two]) => [one! + two! - 100, 0.1 * (one! - 80)], [10, 10], [[0, 40], [0, 100]]), [40, 60]);
  });

  test("stand where nothing they do changes a miss", (): void => {
    assert.deepEqual(settleHumanSizes(() => [5], [10], [[0, 20]]), [10]);
  });

  test("stop in one reading when the start is already within tolerance", (): void => {
    const start: readonly number[] = [80.0005, 60];
    let withTolerance: number = 0;
    const fast = settleHumanSizes((sizes) => {
      ++withTolerance;
      return box(sizes).map((one, i) => one - [560, 200][i]!);
    }, start, [[1, 300], [1, 300]], 10, 0.01);
    assert.equal(withTolerance, 1);
    near(fast, [80, 60]);
    // Positive control: without a tolerance the same start probes the Jacobian and takes several readings.
    let withoutTolerance: number = 0;
    const slow = settleHumanSizes((sizes) => {
      ++withoutTolerance;
      return box(sizes).map((one, i) => one - [560, 200][i]!);
    }, start, [[1, 300], [1, 300]], 10);
    assert.ok(withoutTolerance > 3, `${withoutTolerance} readings`);
    near(slow, [80, 60]);
  });
});
