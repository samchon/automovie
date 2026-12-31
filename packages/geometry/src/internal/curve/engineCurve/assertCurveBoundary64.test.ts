import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCurveBoundary64 } from "@automovie/interface";

import { assertCurveBoundary64 } from "./assertCurveBoundary64";

function boundary(): IAutoMovieCurveBoundary64 {
  const span = [
    [1, 0, 0],
    [1, 1, 0],
    [-1, 1, 0],
    [-1, 0, 0],
  ] as IAutoMovieCurveBoundary64["fullJ"][number];
  return {
    id: "neck",
    section: {
      type: "cubicBezier",
      name: "neck",
      closed: true,
      unit: "mm",
      phaseUnit: "turn",
      phaseIntervals: [0.5, 0.5],
      spans: [span, span],
    },
    fullJ: [span, span],
    longitudinalUnit: "mm",
    longitudinalAxis: [0, 0, 1],
  };
}

describe("assertCurveBoundary64", () => {
  test("admits a closed named section over one turn with one derivative span each", () => {
    assertCurveBoundary64(boundary());
  });

  test("refuses a blank id", () => {
    assert.throws(() => assertCurveBoundary64({ ...boundary(), id: "" }), /named canonical cubic boundary/);
  });

  test("refuses a mismatched name, open section, foreign unit or partial turn", () => {
    const b = boundary();
    for (const section of [
      { ...b.section, name: "other" },
      { ...b.section, closed: false },
      { ...b.section, phaseUnit: "mm" as const },
      { ...b.section, phaseIntervals: [0.5, 0.25] },
      // The representable sums on either side of one turn.
      { ...b.section, phaseIntervals: [0.5, 0.5 - 2 ** -53] },
      { ...b.section, phaseIntervals: [0.5, 0.5 + 2 ** -52] },
    ])
      assert.throws(
        () => assertCurveBoundary64({ ...b, section }),
        /Invalid full physical boundary units or identity/,
      );
  });

  test("refuses a derivative field of another span count", () => {
    const b = boundary();
    assert.throws(
      () => assertCurveBoundary64({ ...b, fullJ: [b.fullJ[0]!] }),
      /Complete physical derivative spans/,
    );
  });
});
