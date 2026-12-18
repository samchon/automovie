import assert from "node:assert/strict";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeStairs } from "../models/architecture/building/AutoMovieArchetypeStairs";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";

/** Two small blocks, `near` and `far`, with a passage between their origins. */
function span(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  props: AutoMovieArchetypeEnvironment.IPassageProps,
) {
  const post = requireArchetypeFixture(
    AutoMovieArchetypeEnvironment.building({
      type: "exterior",
      footprint: {
        type: "rectangle",
        value: { x: 20, z: 0, width: 1, depth: 1 },
      },
      height: 1,
    }),
  );
  return AutoMovieArchetypeEnvironment.create({
    id: "town",
    entries: [
      { id: "near", place: { offset: from }, content: post },
      { id: "far", place: { offset: to }, content: post },
      { id: "span", content: AutoMovieArchetypeEnvironment.passage(props) },
    ],
  });
}

const ENDS = { from: "near", to: "far", width: 1 } as const;
const GROUND: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
const RAISED: IAutoMovieVector3 = { x: 0, y: 1, z: 4 };

describe("AutoMovieArchetypeEnvironment.passage refusals", (): void => {
  for (const [name, to, props] of [
    ["a bridge between unlevel landings", RAISED, { kind: "bridge", ...ENDS }],
    [
      "a ramp steeper than its maximum slope",
      RAISED,
      { kind: "ramp", maximumSlope: 1 / 8, ...ENDS },
    ],
    [
      "a ramp of no maximum slope",
      RAISED,
      { kind: "ramp", maximumSlope: 0, ...ENDS },
    ],
    ["stairs between level landings", AHEAD, { kind: "stairs", steps: 3, ...ENDS }],
    ["stairs of no step", RAISED, { kind: "stairs", steps: 0, ...ENDS }],
    // A flight takes the 2 to 20 risers that the stairs family takes.
    ["stairs of one step", RAISED, { kind: "stairs", steps: 1, ...ENDS }],
    [
      "stairs of more steps than a flight takes",
      RAISED,
      { kind: "stairs", steps: AutoMovieArchetypeStairs.STEPS + 1, ...ENDS },
    ],
    ["a deck of no width", AHEAD, { kind: "bridge", ...ENDS, width: 0 }],
    ["a deck of no thickness", AHEAD, { kind: "bridge", thickness: 0, ...ENDS }],
    ["a deck of no headroom", AHEAD, { kind: "bridge", clearHeight: 0, ...ENDS }],
    [
      "landings at one plan position",
      { x: 0, y: 0.4, z: 0 },
      { kind: "ramp", ...ENDS },
    ],
  ] as const) {
    test(`refuses ${name}`, (): void => {
      const result = span(GROUND, to, props);
      assert.ok(!result.success, "admitted");
      assert.ok(
        result.errors.every(({ path }) => path.startsWith("entries.span")),
        result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
      );
    });
  }

  test("meets an opening square and refuses an oblique approach", (): void => {
    // The doorway stands at (2, 0, 0) in the wall that faces -Z.
    const hall = requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.building({
        type: "levels",
        levels: [
          {
            id: "ground",
            rooms: {
              hall: {
                type: "rectangle",
                value: { x: 0, z: 0, width: 4, depth: 4 },
              },
            },
            openings: [
              {
                id: "door",
                kind: "passage",
                between: { from: "hall", to: null },
                edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } },
                width: 1,
                height: 2.1,
              },
            ],
          },
        ],
      }),
    );
    const post = requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.building({
        type: "exterior",
        footprint: {
          type: "rectangle",
          value: { x: 20, z: 0, width: 1, depth: 1 },
        },
        height: 1,
      }),
    );
    const bridge = (x: number) =>
      AutoMovieArchetypeEnvironment.create({
        id: "town",
        entries: [
          { id: "house", content: hall },
          {
            id: "far",
            place: { offset: { x, y: 0, z: -4 } },
            content: post,
          },
          {
            id: "span",
            content: AutoMovieArchetypeEnvironment.passage({
              kind: "bridge",
              from: { opening: "house/ground/door" },
              to: "far",
              width: 0.8,
            }),
          },
        ],
      });
    const square = bridge(2);
    assert.ok(square.success, square.success ? "" : JSON.stringify(square.errors));
    const oblique = bridge(6);
    assert.ok(!oblique.success, "admitted");
    assert.ok(oblique.errors.every(({ path }) => path.startsWith("entries.span")));
  });

  test("admits the same landings at a slope within the maximum", (): void => {
    const result = span(GROUND, { x: 0, y: 0.5, z: 4 }, {
      kind: "ramp",
      maximumSlope: 1 / 8,
      ...ENDS,
    });
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  });
});
