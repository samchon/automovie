import { strict as assert } from "node:assert";
import { it } from "vitest";

import type { PlainStatement } from "./PlainStatement";
import { foldShifts } from "./foldShifts";

type Points = Extract<
  Extract<PlainStatement, { readonly type: "path" }>["course"],
  { readonly type: "points" }
>;

it("moves each point by the length that depends on a body and keeps the others", () => {
  const world = { type: "world" } as const;
  const way: PlainStatement = {
    type: "path",
    id: "way",
    location: { file: "stage.ts", line: 1, column: 1 },
    during: {
      type: "interval",
      from: { type: "edge", statement: "way", side: "begin" },
      to: null,
    },
    pace: { type: "keyed" },
    course: {
      type: "points",
      frame: { type: "body", body: "walker" },
      in: world,
      attitude: { type: "free" },
      points: [
        { place: { x: 1, y: 2, z: 3 } },
        { place: { x: 1, y: 2, z: 3 }, shift: { z: 0.5 }, corner: true },
      ],
    },
  };
  const folded = foldShifts(way) as Extract<PlainStatement, { readonly type: "path" }>;
  assert.deepEqual((folded.course as Points).points, [
    { place: { x: 1, y: 2, z: 3 } },
    { place: { x: 1, y: 2, z: 3.5 }, corner: true },
  ]);
});
