import { AutoMovieEngineLoftRelief } from "@automovie/engine";
import type { IAutoMovieLoftRelief } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

const relief: IAutoMovieLoftRelief = {
  name: "bump",
  stations: { start: 10, end: 30 },
  phases: { start: 0, end: 1 },
  axis: [1, 0, 0],
  rows: 7,
  columns: 7,
  heights: Array.from({ length: 49 }, (_: unknown, index: number): number =>
    index === 24 ? 9 : 0,
  ),
};

function close(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, index: number): void => {
    assert.ok(Math.abs(value - expected[index]!) <= 1e-11, `component ${index}: ${value}`);
  });
}

describe("AutoMovieEngineLoftRelief", () => {
  test("reads the surface jet of the single cubic bump and vanishes at its edges", () => {
    close(AutoMovieEngineLoftRelief.height(relief, 20, 0.5), [4, 0, 0]);
    for (const [station, phase] of [[5, 0.5], [10, 0.5], [30, 0.5], [20, 1], [20, 2]] as const)
      assert.deepEqual(AutoMovieEngineLoftRelief.height(relief, station, phase), [0, 0, 0]);

    // Half a knot from the centre, B = 23/48, B' = 5/8 and B'' = -1/2.
    // The knot coordinates advance by 1/5 per mm and 4 per radian.
    const b: number = 23 / 48;
    const expected: number[] = [
      9 * b * b,
      9 * b / 8,
      45 * b / 2,
      -9 * b / 50,
      45 / 16,
      -72 * b,
    ];
    close(AutoMovieEngineLoftRelief.height(relief, 17.5, 0.375), expected.slice(0, 3));
    close(AutoMovieEngineLoftRelief.jet(relief, 17.5, 0.375), expected);
    close(AutoMovieEngineLoftRelief.jet({
      ...relief,
      shift: new Array<number>(49).fill(0),
    }, 17.5, 0.375), expected);
  });

  test("adds the station shift before evaluating the height", () => {
    const shift: number[] = Array.from({ length: 49 }, (_: unknown, index: number): number => {
      const row: number = Math.floor(index / 7);
      const column: number = index % 7;
      return row >= 2 && row <= 4 && column >= 2 && column <= 4 ? 2 : 0;
    });
    // The nine central shift controls partition unity at the centre.
    // At the shifted station the central basis is 2/3 - (2/5)^2 + (2/5)^3/2.
    const expected: number = 6 * (2 / 3 - (2 / 5) ** 2 + (2 / 5) ** 3 / 2);
    assert.ok(Math.abs(AutoMovieEngineLoftRelief.jet({ ...relief, shift }, 20, 0.5)[0]! - expected) <= 1e-11);
  });

  test("differentiates a turning direction and keeps a fixed axis constant", () => {
    const turning: IAutoMovieLoftRelief = { ...relief, turn: [0, 0, 1] };
    const c: number = Math.cos(0.5);
    const s: number = Math.sin(0.5);
    const [direction, first, second] = AutoMovieEngineLoftRelief.direction(turning, 1);
    close(direction, [c, 0, s]);
    close(first, [-s, 0, c]);
    close(second, [-c, 0, -s]);
    assert.deepEqual(AutoMovieEngineLoftRelief.direction(relief, 0.2),
      [[1, 0, 0], [0, 0, 0], [0, 0, 0]]);
  });

  test("reads equal phases as a full turn and a reversed pair across the seam", () => {
    assert.equal(AutoMovieEngineLoftRelief.width({
      ...relief, phases: { start: 1, end: 1 },
    }), 2 * Math.PI);
    assert.ok(Math.abs(AutoMovieEngineLoftRelief.width({
      ...relief, phases: { start: 6, end: 0.5 },
    }) - (2 * Math.PI - 5.5)) <= 1e-12);
  });
});
