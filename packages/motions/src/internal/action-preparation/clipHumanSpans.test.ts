import assert from "node:assert/strict";
import { test } from "node:test";

import { clipHumanSpans } from "./clipHumanSpans";

test("keeps the spans that overlap the window, clipped to it, with their own fields", () => {
  const spans = [
    { name: "before", start: 0, end: 1 },
    { name: "entering", start: 0.5, end: 2 },
    { name: "inside", start: 1.2, end: 1.8 },
    { name: "leaving", start: 1.5, end: 4 },
    { name: "after", start: 3, end: 5 },
    { name: "around", start: -1, end: 9 },
  ] as const;
  assert.deepEqual(clipHumanSpans(spans, 1, 3), [
    { name: "entering", start: 1, end: 2 },
    { name: "inside", start: 1.2, end: 1.8 },
    { name: "leaving", start: 1.5, end: 3 },
    { name: "around", start: 1, end: 3 },
  ]);
});

test("drops a span that only touches the window's ends", () => {
  assert.deepEqual(
    clipHumanSpans(
      [
        { start: 0, end: 1 },
        { start: 3, end: 4 },
      ],
      1,
      3,
    ),
    [],
  );
});
