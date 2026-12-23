import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { jet } from "./jet";
import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";

const close = (actual: number[], expected: number[]): void =>
  expected.forEach((v: number, k: number): void =>
    assert.ok(Math.abs(actual[k]! - v) < 1e-14, `${actual[k]} vs ${v}`),
  );

describe("jet", () => {
  test("reads station derivatives of a uniformly translating section", () => {
    // Every control moves by s = (0.5, -0.25) and accelerates by (0.1, 0.2), so
    // the section's station jet is that translation at every phase.
    const out: IAutoMovieLoftSectionJet = jet(
      {
        kind: "jet",
        order: 4,
        rows: [
          [2, 2, 2, 2, -1, -1, -1, -1],
          [0.5, 0.5, 0.5, 0.5, -0.25, -0.25, -0.25, -0.25],
          [0.1, 0.1, 0.1, 0.1, 0.2, 0.2, 0.2, 0.2],
        ],
      },
      2.2,
    );
    close(out.p, [2, -1]);
    close(out.t, [0, 0]);
    close(out.s, [0.5, -0.25]);
    close(out.ss, [0.1, 0.2]);
    close(out.st, [0, 0]);
  });

  test("refuses a station prepared without derivatives", () => {
    assert.throws(
      () => jet({ kind: "value", order: 1, rows: [[1, 1]] }, 0),
      /no prepared physical source2/,
    );
  });
});
