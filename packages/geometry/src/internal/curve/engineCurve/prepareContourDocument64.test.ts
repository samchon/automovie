import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieContourLoft64 } from "@automovie/interface";

import { contourStripOracle } from "../../test/engine/contourStripOracle";
import { readGeometryRefusal } from "../../test/engine/geometry/readGeometryRefusal";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import { prepareContourDocument64 } from "./prepareContourDocument64";

const loop = (winding: 1 | -1) => ({ curve: {} as IAutoMovieContourLoft64.ISectionLoop["curve"], winding });

describe("prepareContourDocument64", () => {
  const input: IAutoMovieContourLoft64 = {
    chordToleranceMm: 0.5,
    sections: [
      { coordinateMm: 0, loops: [loop(1)] },
      { coordinateMm: 5, loops: [] },
      { coordinateMm: 10, loops: [loop(1), loop(-1)] },
    ],
    events: [
      {
        name: "split",
        coordinateMm: 5,
        beforeMm: 0,
        afterMm: 10,
        before: [0],
        after: [0, 1],
        kind: "saddle",
        regular: true,
        terminal: [1, 2, 3],
      },
    ],
    intervals: [],
  };

  test("drops an empty section at an admitted event and maps the event", () => {
    const document = requireGeometryValue(prepareContourDocument64(input));
    assert.deepEqual(document.slices.map((s) => s.y), [0, 10]);
    assert.deepEqual(document.slices[1]!.loops.map((l) => l.winding), [1, -1]);
    const [prepared] = document.events;
    assert.deepEqual(prepared, {
      y: 5,
      y0: 0,
      y1: 10,
      point: [1, 2, 3],
      below: [{ loop: 0, winding: 1 }],
      above: [
        { loop: 0, winding: 1 },
        { loop: 1, winding: -1 },
      ],
      lowerLinkComponents: 1,
      upperLinkComponents: 1,
      manifoldLink: true,
      equalHeightNeighbour: false,
    });
  });

  test("keeps the empty section of an unsupported event and records the reason", () => {
    const document = requireGeometryValue(prepareContourDocument64({
      ...input,
      events: [{ ...input.events[0]!, afterMm: 5, after: [] }],
    }));
    assert.deepEqual(document.slices.map((s) => s.y), [0, 5, 10]);
    assert.match(document.events[0]!.unsupported!, /does not lie inside its saved bracket/);
  });

  test("names what left an event unresolved when its own empty section takes its bracket", () => {
    const refused = prepareContourDocument64({
      ...input,
      events: [{ ...input.events[0]!, name: " " }],
    });
    assert.match(
      readGeometryRefusal(refused),
      /require adjacent saved brackets\. Critical event unresolved: Event name is empty/,
    );
    assert.equal(refused.value, null);
  });

  test("keeps the document when only an interval address is refused", () => {
    const refused = prepareContourDocument64({
      ...input,
      intervals: [
        { beforeMm: 0, afterMm: 10, groups: [] },
        { beforeMm: 0, afterMm: 5, groups: [] },
      ],
    });
    assert.match(readGeometryRefusal(refused), /must select an adjacent saved pair/);
    // The section at 5 is dropped for the event, so only the first interval has a slab.
    assert.deepEqual(refused.value?.slices.map((s) => s.y), [0, 10]);
    assert.deepEqual(refused.value?.intervalSlabs, [1, undefined]);
  });

  test("refuses a nonpositive chord tolerance, unordered sections or an unsaved event bracket", () => {
    for (const [change, reason] of [
      [{ chordToleranceMm: 0 }, /Positive physical curve chord tolerance/],
      [{ sections: [...input.sections].reverse() }, /Increasing section coordinates/],
      [{ events: [{ ...input.events[0]!, afterMm: 7 }] }, /ordered saved sections/],
    ] as const) {
      const refused = prepareContourDocument64({ ...input, ...change });
      assert.match(readGeometryRefusal(refused), reason);
      assert.equal(refused.value, null);
    }
  });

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
            curve: contourStripOracle.curve(`r${i}`, [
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
          curve: contourStripOracle.curve("end", [
            [0, count * 20, 0],
            [2, count * 20, 0],
            [2, count * 20, 2],
            [0, count * 20, 2],
          ]),
          winding: 1,
        },
      ],
    });
    const res = prepareContourDocument64({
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
