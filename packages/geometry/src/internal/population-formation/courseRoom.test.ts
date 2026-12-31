import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePopulationLayoutPath } from "@automovie/interface";

import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { courseRoom } from "./courseRoom";

/** A drawn line with its stated deviation. The room reads its measured length and not its points. */
function along(deviation?: number): IAutoMoviePopulationLayoutPath["along"] {
  return { points: [], ...(deviation !== undefined && { deviation }) };
}

describe("courseRoom", () => {
  test("counts a station that the length only just reaches as whole numbers do", () => {
    // Every value below is a whole number of 2^-70.
    const whole = (value: number): bigint => BigInt(value * 2 ** 70);
    let missed: number = 0;
    for (const spacing of [0.1, 0.3, 0.7, 1.1])
      for (const deviation of [0.001, 0.01])
        for (let gaps: number = 1; gaps <= 60; ++gaps)
          for (const step of [-1, 0, 1]) {
            // A length that ends on a station, or a rounding step before or after it.
            const length: number = (gaps * spacing - deviation) * (1 + step * Number.EPSILON);
            const fit: number = Number((whole(length) + whole(deviation)) / whole(spacing));
            const layout = { along: along(deviation), spacing };
            assert.equal(courseRoom(layout, { length, closed: false }), fit + 1, `${length} by ${spacing}`);
            assert.equal(courseRoom(layout, { length, closed: true }), Math.max(1, fit), `${length} by ${spacing}`);
            if (Math.floor((length + deviation) / spacing) !== fit) ++missed;
          }
    // The rounded quotient alone misses some of these stations.
    assert.ok(missed > 0);
  });

  test("counts where the sum of its lengths has no finite number", () => {
    // 3.4e308 m hold three gaps of 1e308 m.
    assert.equal(courseRoom({ along: along(1.7e308), spacing: 1e308 }, { length: 1.7e308, closed: false }), 4);
  });

  test("allows the drawn deviation where a line states none", () => {
    const at = (length: number): number => courseRoom({ along: along(), spacing: 1 }, { length, closed: false });
    assert.equal(at(3 - DRAWN_DEVIATION / 2), 4);
    assert.equal(at(3 - DRAWN_DEVIATION * 2), 3);
  });

  test("has one place on a point and no end of them without a spacing", () => {
    assert.equal(courseRoom({ along: along(), spacing: 1 }, { length: 0, closed: false }), 1);
    assert.equal(courseRoom({ along: along() }, { length: 5, closed: true }), Infinity);
  });
});
