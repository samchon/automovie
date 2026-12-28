import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieContourLoft64 } from "@automovie/interface";

import { contourStripOracle as O } from "../../test/engine/contourStripOracle";
import { admitContourDocument64 } from "./admitContourDocument64";

describe("admitContourDocument64", () => {
  test("indexes supported event coordinates in a Set instead of O(sections * events) scanning (NM69)", () => {
    const count: number = 60;
    let coordReads: number = 0;
    const sections: IAutoMovieContourLoft64.ISection[] = [];
    const events: IAutoMovieContourLoft64.IEvent[] = [];
    const intervals: IAutoMovieContourLoft64.IInterval[] = [];
    // Alternate populated sections and empty terminal sections.
    for (let i: number = 0; i < count; ++i) {
      const yBase: number = i * 20;
      const yEmpty: number = yBase + 10;
      sections.push({
        coordinateMm: yBase,
        loops: [
          {
            curve: O.curve(`r${i}`, [
              [0, yBase, 0],
              [2, yBase, 0],
              [2, yBase, 2],
              [0, yBase, 2],
            ]),
            winding: 1,
          },
        ],
      });
      sections.push({
        get coordinateMm(): number {
          coordReads += 1;
          return yEmpty;
        },
        loops: [],
      });
      events.push({
        name: `cap-${i}`,
        kind: "maximum",
        regular: true,
        coordinateMm: yEmpty,
        beforeMm: yBase,
        afterMm: yBase + 20,
        before: [0],
        after: [],
        terminal: [1, yEmpty, 1],
      });
    }
    sections.push({
      coordinateMm: count * 20,
      loops: [
        {
          curve: O.curve("end", [
            [0, count * 20, 0],
            [2, count * 20, 0],
            [2, count * 20, 2],
            [0, count * 20, 2],
          ]),
          winding: 1,
        },
      ],
    });
    const res = admitContourDocument64({
      sections,
      events,
      intervals,
      chordToleranceMm: 0.25,
    });
    assert.ok(res.success);
    // Must read each empty section's coordinateMm O(1) times (<= 5 per section), not O(events) times.
    assert.ok(
      coordReads <= 5 * count,
      `expected <= ${5 * count} empty-section coordinateMm reads, got ${coordReads}`,
    );
  });
});
