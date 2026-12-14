
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { findVehicleCrossings } from "./findVehicleCrossings";

describe("findVehicleCrossings", () => {
  test("finds each sign change's root to binary64", () => {
    // t^2 - 2 crosses at sqrt 2 on [1, 2].
    const [root] = findVehicleCrossings((t: number): number => t * t - 2, [0, 1, 2, 3]);
    assert.ok(Math.abs(root! - Math.SQRT2) <= 2 * Number.EPSILON * Math.SQRT2);
  });

  test("finds one crossing per piece whose ends differ in sign, in time order", () => {
    // cos crosses at pi/2 and 3pi/2.
    const roots = findVehicleCrossings(Math.cos, [0, 1, 2, 3, 4, 5]);
    assert.equal(roots.length, 2);
    assert.ok(Math.abs(roots[0]! - Math.PI / 2) <= 1e-15);
    assert.ok(Math.abs(roots[1]! - (3 * Math.PI) / 2) <= 1e-14);
  });

  test("reports none for fewer than two edges or one sign throughout", () => {
    assert.deepEqual(findVehicleCrossings((t: number): number => t, [1]), []);
    assert.deepEqual(findVehicleCrossings((t: number): number => t + 1, [0, 1, 2]), []);
  });

  test("reads the edges through the supplied readings", () => {
    const reads: number[] = [];
    findVehicleCrossings(
      (t: number): number => t - 1.5,
      [0, 1, 2],
      (index: number): number => {
        reads.push(index);
        return index - 1.5;
      },
    );
    assert.deepEqual(reads, [0, 1, 2]);
  });

  test("finds the entering and leaving crossings using prepared edge values", () => {
    const signal = (seconds: number): number =>
      (seconds - 1.5) * (4.5 - seconds);
    const edges = [0, 2, 4, 6];
    const edgeReads: number[] = [];
    const interior = (seconds: number): number => {
      assert.ok(!edges.includes(seconds));
      return signal(seconds);
    };
    const crossings = findVehicleCrossings(interior, edges, (index) => {
      edgeReads.push(index);
      return signal(edges[index]!);
    });

    assert.deepEqual(crossings, [1.5, 4.500000000000001]);
    assert.deepEqual(edgeReads, [0, 1, 2, 3]);
  });
});
