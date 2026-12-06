import type { IAutoMovieLoftRelief } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineLoftAdmissionError } from "../AutoMovieEngineLoftAdmissionError";
import { bearing } from "./bearing";

const relief: IAutoMovieLoftRelief = {
  name: "ridge",
  stations: { start: 10, end: 30 },
  phases: { start: 0, end: 1 },
  axis: [1, 0, 0],
  turn: [0, 0, 1],
  rows: 4,
  columns: 4,
  heights: new Array<number>(16).fill(0),
};

function close(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, index: number): void =>
    assert.ok(Math.abs(value - expected[index]!) <= 1e-12, `${index}: ${value}`),
  );
}

describe("bearing", () => {
  test("turns the axis by a constant field angle with vanishing partials", () => {
    // A constant net reproduces its value; cubic B-splines partition unity.
    const angle: number = 0.3;
    const [e, ...partials] = bearing(
      { ...relief, bearing: { turn: new Array<number>(16).fill(angle) } },
      20,
      0.5,
    );
    close(e!, [Math.cos(angle), 0, Math.sin(angle)]);
    for (const partial of partials) close(partial, [0, 0, 0]);
  });

  test("tilts a constant field toward the axis-by-turn binormal", () => {
    // c = a × b = [1, 0, 0] × [0, 0, 1] = [0, -1, 0].
    const tilt: number = 0.4;
    const [e] = bearing(
      {
        ...relief,
        bearing: { turn: new Array<number>(16).fill(0), tilt: new Array<number>(16).fill(tilt) },
      },
      20,
      0.5,
    );
    close(e!, [Math.cos(tilt), -Math.sin(tilt), 0]);
  });

  test("refuses a field without its turn direction or with misfit nets", () => {
    const declared: IAutoMovieLoftRelief.IBearing = { turn: new Array<number>(16).fill(0) };
    const unturned: IAutoMovieLoftRelief = {
      name: relief.name,
      stations: relief.stations,
      phases: relief.phases,
      axis: relief.axis,
      rows: relief.rows,
      columns: relief.columns,
      heights: relief.heights,
      bearing: declared,
    };
    assert.throws(
      () => bearing(unturned, 20, 0.5),
      (error: unknown): boolean =>
        error instanceof AutoMovieEngineLoftAdmissionError && /needs its turn direction/.test(error.message),
    );
    assert.throws(
      () => bearing({ ...relief, bearing: { turn: [0] } }, 20, 0.5),
      /nets hold 16 values each/,
    );
    assert.throws(
      () => bearing({ ...relief, bearing: { ...declared, tilt: [0, 0] } }, 20, 0.5),
      /nets hold 16 values each/,
    );
  });
});
