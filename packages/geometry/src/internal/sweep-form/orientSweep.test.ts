import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { orientSweep } from "./orientSweep";
import type { IAutoMovieSweepOrientation } from "../../geometry/sweep/IAutoMovieSweepOrientation";
import type { IAutoMovieSweepTransport } from "../../geometry/sweep/IAutoMovieSweepTransport";

/**
 * A transport rising along z whose carried plane turns about z by a quarter
 * turn per unit of u.
 *
 * @param framed Receives each place whose frame is read.
 */
function turning(framed: number[] = []): Pick<IAutoMovieSweepTransport, "point" | "frame"> {
  return {
    point: (u: number, out: Float64Array, at: number): void => out.set([0, 0, u], at),
    frame: (u: number, out: Float64Array, at: number): void => {
      framed.push(u);
      const a: number = (u * Math.PI) / 2;
      out.set(
        [0, 0, u, Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 1],
        at,
      );
    },
  };
}

function read(orientation: IAutoMovieSweepOrientation, u: number): number[] {
  const out: Float64Array = new Float64Array(14);
  orientation.frame(u, out, 2);
  return [...out.slice(2)];
}

function near(actual: number[], expected: number[], what: string): void {
  assert.ok(
    actual.every(
      (value: number, k: number): boolean =>
        Math.abs(value - expected[k]!) <= 1e-12,
    ),
    `${what}: ${actual}`,
  );
}

const S: number = Math.SQRT1_2;

describe("orientSweep", () => {
  test("passes the carried frame through when no station is turned", () => {
    const orientation: IAutoMovieSweepOrientation = orientSweep({
      transport: turning(),
      knots: Float64Array.from([0, 1]),
      fixed: false,
    });
    orientation.update();
    near(read(orientation, 0.5), [0, 0, 0.5, S, S, 0, -S, S, 0, 0, 0, 1], "u 0.5");
    // Inputs outside the spine read its ends.
    near(read(orientation, 1.5), [0, 0, 1, 0, 1, 0, -1, 0, 0, 0, 0, 1], "u 1.5");
  });

  test("meets each given station rotation and blends the turn between", () => {
    const orientation: IAutoMovieSweepOrientation = orientSweep({
      transport: turning(),
      knots: Float64Array.from([0, 1]),
      fixed: false,
    });
    // Station 1 holds the identity plane against a carried quarter turn.
    orientation.rotations.set([0, 0, 0, 1], 4);
    orientation.given[1] = 1;
    orientation.update();
    const identity: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    near(read(orientation, 1), [0, 0, 1, ...identity], "station 1");
    near(read(orientation, 0), [0, 0, 0, ...identity], "station 0");
    // Half of the undoing turn cancels the half-carried turn.
    near(read(orientation, 0.5), [0, 0, 0.5, ...identity], "between");
  });

  test("holds the fixed start plane and the end stations' rotations beyond them", () => {
    const framed: number[] = [];
    const orientation: IAutoMovieSweepOrientation = orientSweep({
      transport: turning(framed),
      knots: Float64Array.from([0.25, 0.75]),
      fixed: true,
    });
    orientation.update();
    // A fixed orientation keeps the start plane while the origin travels.
    near(read(orientation, 0.6), [0, 0, 0.6, 1, 0, 0, 0, 1, 0, 0, 0, 1], "fixed");
    // A quarter turn about z at the first station, about x at the last.
    orientation.rotations.set([0, 0, S, S, S, 0, 0, S]);
    orientation.given.set([1, 1]);
    orientation.update();
    near(read(orientation, 0.1), [0, 0, 0.1, 0, 1, 0, -1, 0, 0, 0, 0, 1], "before");
    near(read(orientation, 0.9), [0, 0, 0.9, 1, 0, 0, 0, 0, 1, 0, -1, 0], "after");
    // A path prepared for a fixed orientation has its frame at the start alone, read once per update.
    assert.ok(framed.length <= 2 && framed.every((u) => u === 0), `${framed}`);
  });
});
