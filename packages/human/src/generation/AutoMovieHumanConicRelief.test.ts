import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type {
  IAutoMovieHumanConicRelief,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { AutoMovieHumanConicRelief } from "../index";

describe("Conic relief reflection", () => {
  const original: IAutoMovieLoftRelief = {
    name: "ridge",
    stations: { start: 0, end: 10 },
    phases: { start: -0.5, end: 0.5 },
    axis: [1, 0, 0],
    turn: [0, 0, 1],
    rows: 7,
    columns: 7,
    heights: Array.from({ length: 49 }, (_, index) =>
      index === 23 ? 1 : index === 24 ? 2 : 0,
    ),
  };
  const opposite: Omit<IAutoMovieHumanConicRelief.ITwin, "twin"> = {
    name: "opposite ridge",
    phases: { start: -0.5, end: 0.5 },
    axis: [1, 0, 0],
    turn: [0, 0, -1],
  };

  it("reverses each row independently", () => {
    const expected: number[] = new Array<number>(49).fill(0);
    expected[24] = 2;
    expected[25] = 1;

    assert.deepEqual(
      [...AutoMovieHumanConicRelief.twin(original, opposite).heights],
      expected,
    );
  });

  it("refuses to copy an unreflected direction field", () => {
    const withBearing: IAutoMovieLoftRelief = {
      ...original,
      bearing: { turn: new Array<number>(49).fill(0) },
    };

    assert.throws(
      () => AutoMovieHumanConicRelief.twin(withBearing, opposite),
      /carries a direction field/,
    );
  });
});
