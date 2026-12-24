import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { direction } from "./direction";
import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";

const relief: IAutoMovieLoftRelief = {
  name: "bump",
  stations: { start: 10, end: 30 },
  phases: { start: 0, end: 1 },
  axis: [1, 0, 0],
  rows: 4,
  columns: 4,
  heights: new Array<number>(16).fill(0),
};

function close(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, index: number): void =>
    assert.ok(Math.abs(value - expected[index]!) <= 1e-15, `${index}: ${value}`),
  );
}

describe("direction", () => {
  test("keeps a fixed axis constant, with zero phase partials", () => {
    assert.deepEqual(direction(relief, 0.2), [[1, 0, 0], [0, 0, 0], [0, 0, 0]]);
  });

  test("turns from the axis toward the turn direction about the window centre", () => {
    // Phase 1 lies half a radian past the centre 0.5.
    const turning: IAutoMovieLoftRelief = { ...relief, turn: [0, 0, 1] };
    const c: number = Math.cos(0.5);
    const s: number = Math.sin(0.5);
    const [e, first, second] = direction(turning, 1);
    close(e, [c, 0, s]);
    close(first, [-s, 0, c]);
    close(second, [-c, 0, -s]);
  });

  test("reads the axis itself at the window centre", () => {
    const [e, first] = direction({ ...relief, turn: [0, 1, 0] }, 0.5);
    close(e, [1, 0, 0]);
    close(first, [0, 1, 0]);
  });
});
