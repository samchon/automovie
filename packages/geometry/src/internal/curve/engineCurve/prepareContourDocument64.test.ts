import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieContourLoft64 } from "@automovie/interface";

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
    const document = prepareContourDocument64(input);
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
    const document = prepareContourDocument64({
      ...input,
      events: [{ ...input.events[0]!, afterMm: 5, after: [] }],
    });
    assert.deepEqual(document.slices.map((s) => s.y), [0, 5, 10]);
    assert.match(document.events[0]!.unsupported!, /does not lie inside its saved bracket/);
  });

  test("names what left an event unresolved when its own empty section takes its bracket", () => {
    assert.throws(
      () =>
        prepareContourDocument64({
          ...input,
          events: [{ ...input.events[0]!, name: " " }],
        }),
      /require adjacent saved brackets\. Critical event unresolved: Event name is empty/,
    );
  });

  test("refuses a nonpositive chord tolerance or unordered sections", () => {
    assert.throws(() => prepareContourDocument64({ ...input, chordToleranceMm: 0 }), /Positive physical curve chord tolerance/);
    assert.throws(
      () => prepareContourDocument64({ ...input, sections: [...input.sections].reverse() }),
      /Increasing section coordinates/,
    );
  });
});
