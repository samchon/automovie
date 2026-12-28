import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { settleHumanSizes } from "./settleHumanSizes";

const near = (actual: readonly number[], expected: readonly number[]): void =>
  assert.ok(actual.every((one, i) => Math.abs(one - expected[i]!) < 1e-3), `${actual.join(", ")} for ${expected.join(", ")}`);

/** Half axes of a box with a tape round it and a diagonal: both sizes answer both. */
const box = ([wide, deep]: readonly number[]): readonly [round: number, across: number] => [4 * (wide! + deep!), 2 * Math.sqrt(wide! * wide! + deep! * deep!)];

describe("sizes that are found together", (): void => {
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
