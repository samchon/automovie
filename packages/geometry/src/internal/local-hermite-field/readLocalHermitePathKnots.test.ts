import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieCubicBezierControls3, IAutoMovieCubicBezierCurve64 } from "@automovie/interface";

import { readLocalHermitePathKnots } from "./readLocalHermitePathKnots";

const path = (
  spans: AutoMovieCubicBezierControls3[],
  phaseIntervals: number[],
  closed: boolean = false,
): IAutoMovieCubicBezierCurve64 =>
  ({
    type: "cubicBezier",
    name: "station",
    closed,
    unit: "mm",
    phaseUnit: "normalized",
    phaseIntervals,
    spans,
  }) as IAutoMovieCubicBezierCurve64;

describe("readLocalHermitePathKnots", () => {
  const first: AutoMovieCubicBezierControls3 = [
    [0, 0, 0],
    [0.5, 0, 0],
    [1, 0, 0],
    [1.5, 0, 0],
  ];
  const second: AutoMovieCubicBezierControls3 = [
    [1.5, 0, 0],
    [2, 0, 0],
    [2.5, 0, 0],
    [3, 0, 0],
  ];

  test("reads the normalized span knots of a continuous path", () => {
    assert.deepEqual(readLocalHermitePathKnots(path([first], [1])), [0, 1]);
    assert.deepEqual(readLocalHermitePathKnots(path([first, second], [0.5, 0.5])), [0, 0.5, 1]);
  });

  test("reads a path measured in millimetres or turns by its shares", () => {
    for (const phaseUnit of ["mm", "turn"] as const)
      assert.deepEqual(readLocalHermitePathKnots({ ...path([first, second], [3, 1]), phaseUnit }), [0, 0.75, 1]);
  });
  test("refuses a closed path", () => {
    assert.throws(
      () => readLocalHermitePathKnots(path([first], [1], true)),
      /^Error: Open millimetre cubic paths required$/,
    );
  });

  test("refuses a gap between spans", () => {
    assert.throws(
      () => readLocalHermitePathKnots(path([first, first], [0.5, 0.5])),
      /^Error: A source path must have continuous span endpoints$/,
    );
  });

  test("refuses phase widths that miss one normalized turn", () => {
    assert.throws(
      () => readLocalHermitePathKnots(path([first, second], [0.25, 0.25])),
      /Phase widths must cover one normalized turn/,
    );
  });
});
