import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { listWaySpans } from "./listWaySpans";

/** A scalar way marked at each change of piece, with unit slope throughout. */
function marked(times: readonly number[]): IAutoMovieStagedCurve {
  return {
    kind: "scalar", width: 1, times: Float64Array.from(times),
    coefficients: Float64Array.from(times.slice(0, -1).flatMap((value) => [value, 1, 0, 0])),
  };
}

for (const [duration, scale, start] of [[1.75, 1, 0], [3.5, 2, 0], [1.75, 1, 8], [1, 1, 0]] as const)
  for (const reversed of [false, true])
    test(`linear progress crosses a piece at its algebraic second (${duration}, ${start}, ${reversed})`, (): void => {
      const progress = lineCurve("scalar", start, start + duration, [reversed ? 1 : 0], [reversed ? 0 : 1]);
      const marks = [0, 0.35 * scale / duration, 0.7 * scale / duration, 1];
      const [v, slope, a, b] = progress.coefficients;
      assert.ok(a === 0 && b === 0);
      const spans = listWaySpans(marked(marks), progress);
      const times = marks.slice(1, -1).map((knot) => start + (knot - v!) / slope!).sort((x, y) => x - y);
      assert.deepEqual(spans.map(({ piece }) => piece), reversed ? [2, 1, 0] : [0, 1, 2]);
      assert.deepEqual(spans.map(({ from }) => from), [start, ...times]);
      assert.deepEqual(spans.map(({ to }) => to), [...times, start + duration]);
    });

test("nearby linear crossings have distinct intervals when the clock can represent both", (): void => {
  const times = [0, 0.5, 0.5 + Number.EPSILON, 1];
  const spans = listWaySpans(marked(times), lineCurve("scalar", 0, 1, [0], [1]));
  assert.deepEqual(spans.map(({ piece, from, to }) => [piece, from, to]),
    times.slice(1).map((to, index) => [index, times[index], to]));
});

// At one second the progress resets to the middle of the way. It can
// reach that mark either at the reset itself or a full half-second earlier.
for (const sign of [-1, 1])
  for (const early of [false, true])
    test(`a slow linear crossing keeps both sides before a reset (${sign}, crosses early ${early})`, (): void => {
      const step = sign * 1024 * Number.EPSILON;
      const progress: IAutoMovieStagedCurve = {
        kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2),
        coefficients: Float64Array.of(0.5 - step, early ? 2 * step : step, 0, 0, 0.5, 0, 0, 0),
      };
      const spans = listWaySpans(marked([0, 0.5, 1]), progress);
      const before = sign > 0 ? 0 : 1;
      const pieceAt = (second: number) => spans.find(({ from, to }) => from <= second && second < to)?.piece;
      assert.equal(pieceAt(0.25), before);
      assert.equal(pieceAt(0.5), early ? 1 - before : before);
      assert.equal(pieceAt(0.75), early ? 1 - before : before);
      assert.equal(pieceAt(1), 1);
      assert.equal(spans.length, early ? 3 : 2);
    });

test("a nonlinear progress visits both sides of its turn and keeps the order", (): void => {
  // 2t - t squared crosses 3/4 at 1/2 and again at 3/2.
  const spans = listWaySpans(marked([0, 0.75, 1]), {
    kind: "scalar", width: 1, times: Float64Array.of(0, 2),
    coefficients: Float64Array.of(0, 2, -1, 0),
  });
  assert.deepEqual(spans.map(({ piece }) => piece), [0, 1, 0]);
  for (const [i, { from, to }] of spans.entries()) {
    assert.ok(Math.abs(from - [0, 0.5, 1.5][i]!) <= 2e-15);
    assert.ok(Math.abs(to - [0.5, 1.5, 2][i]!) <= 2e-15);
  }
});
