import { environmentAnchor } from "../internal/test/archetypes/environmentAnchor";
import { environmentCompiler } from "../internal/test/archetypes/environmentCompiler";
import { walkablePatches } from "../internal/test/archetypes/walkablePatches";
import { compileEnvironment } from "../internal/test/archetypes/compileEnvironment";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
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
  const post = AutoMovieArchetypeEnvironment.building({ file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 20, column: 16 }, {
      type: "exterior",
      color: "#c1b7a5",
      footprint: {
        type: "rectangle",
        value: { x: 20, z: 0, width: 1, depth: 1 },
      },
      height: 1,
    });
  return compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 30, column: 10 },
    id: "town",
    entries: [
      { id: "near", place: { offset: from }, type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 33, column: 46 }, content: post },
      { id: "far", place: { offset: to }, type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 34, column: 43 }, content: post },
      { id: "span", type: "connect", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 35, column: 21 }, content: AutoMovieArchetypeEnvironment.passage(props) },
    ],
  });
}

const ENDS = { from: ["near"], to: ["far"], color: "#aaa398", width: 1 } as const;
const DECK = { ...ENDS, thickness: 0.18 } as const;
const GROUND: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
const RAISED: IAutoMovieVector3 = { x: 0, y: 1, z: 4 };

describe("AutoMovieArchetypeEnvironment.passage refusals", (): void => {
  for (const [name, to, props, field] of [
    ["a bridge between unlevel landings", RAISED, { kind: "bridge", ...DECK }, "to"],
    [
      "a ramp steeper than its maximum slope",
      RAISED,
      { kind: "ramp", maximumSlope: 1 / 8, ...DECK },
      "form.maximumSlope",
    ],
    [
      "a ramp of no maximum slope",
      RAISED,
      { kind: "ramp", maximumSlope: 0, ...DECK },
      "form.maximumSlope",
    ],
    ["stairs between level landings", AHEAD, { kind: "stairs", steps: 3, ...ENDS }, "to"],
    ["stairs of no step", RAISED, { kind: "stairs", steps: 0, ...ENDS }, "form.steps.count"],
    // A flight takes the 2 to 20 risers that the stairs family takes.
    ["stairs of one step", RAISED, { kind: "stairs", steps: 1, ...ENDS }, "form.steps.count"],
    [
      "stairs of more steps than a flight takes",
      RAISED,
      { kind: "stairs", steps: AutoMovieArchetypeStairs.STEPS + 1, ...ENDS },
      "form.steps.count",
    ],
    ["a deck of no width", AHEAD, { kind: "bridge", ...DECK, width: 0 }, "width"],
    ["a deck of no thickness", AHEAD, { kind: "bridge", thickness: 0, ...ENDS }, "form.thickness"],
    ["a deck of no headroom", AHEAD, { kind: "bridge", clearHeight: 0, ...DECK }, "headroom"],
    [
      "landings at one plan position",
      { x: 0, y: 0.4, z: 0 },
      { kind: "ramp", ...DECK },
      "to",
    ],
  ] as const) {
    test(`refuses ${name} at its ${field}`, (): void => {
      const result = span(GROUND, to, props);
      assert.ok(!result.success, "admitted");
      assert.deepEqual(
        result.errors.map(({ path }) => path),
        [`$.entries.span.content.${field}`],
        result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
      );
    });
  }

  test("meets an opening square and refuses an oblique approach", (): void => {
    // The doorway stands at (2, 0, 0) in the wall that faces -Z.
    const hall = AutoMovieArchetypeEnvironment.building({ file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 91, column: 18 }, {
        type: "levels",
        color: "#c1b7a5",
        wallThickness: 0.15,
        slabThickness: 0.18,
        levels: [
          {
            id: "ground",
            height: 2.8,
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
                offset: 0,
                edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } },
                width: 1,
                height: 2.1,
              },
            ],
          },
        ],
      });
    const post = AutoMovieArchetypeEnvironment.building({ file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 115, column: 18 }, {
        type: "exterior",
        color: "#c1b7a5",
        footprint: {
          type: "rectangle",
          value: { x: 20, z: 0, width: 1, depth: 1 },
        },
        height: 1,
      });
    const bridge = (x: number) =>
      compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 130, column: 7 },
        id: "town",
        entries: [
          { id: "house", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 133, column: 26 }, content: hall },
          {
            id: "far",
            place: { offset: { x, y: 0, z: -4 } },
            type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 137, column: 13 }, content: post,
          },
          {
            id: "span",
            type: "connect", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 141, column: 13 }, content: AutoMovieArchetypeEnvironment.passage({
              kind: "bridge",
              from: { opening: ["house", "ground", "door"] },
              to: ["far"],
              color: "#aaa398",
              width: 0.8,
              thickness: 0.18,
            }),
          },
        ],
      });
    const square = bridge(2);
    assert.ok(square.success, square.success ? "" : JSON.stringify(square.errors));
    const oblique = bridge(6);
    assert.ok(!oblique.success, "admitted");
    assert.deepEqual(
      oblique.errors.map(({ path }) => path),
      ["$.entries.span.content.from"],
    );
    assert.match(oblique.errors[0]!.reason, /degrees off square/);
  });

  test("admits the same landings at a slope within the maximum", (): void => {
    const result = span(GROUND, { x: 0, y: 0.5, z: 4 }, {
      kind: "ramp",
      maximumSlope: 1 / 8,
      ...DECK,
    });
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  });
});

describe("AutoMovieArchetypeEnvironment.passage spans", (): void => {
  function compile(
    props: AutoMovieArchetypeEnvironment.IPassageProps,
    height: number,
  ) {
    const post = (id: string, z: number, y: number) => ({
      id,
      place: { offset: { x: 0, y, z } },
      type: "place" as const, location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 179, column: 7 },
      content: {
        type: "mass" as const,
        outline: { type: "rectangle" as const, x: 20, z: 0, width: 1, depth: 1 },
        height: 1,
        finish: { color: "#808080" },
      },
    });
    const result = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 187, column: 20 },
      id: "town",
      entries: [
        post("near", 0, 0),
        post("far", 10, height),
        { id: "span", type: "connect", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 192, column: 23 }, content: AutoMovieArchetypeEnvironment.passage(props) },
      ],
    });
    if (!result.success)
      assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
    return result.value;
  }

  test("spans two landings as a deck, a slope or steps", (): void => {
    const ends = { from: ["near"], to: ["far"], color: "#aaa398", width: 2 } as const;
    const nodes = (place: ReturnType<typeof compile>): string[] =>
      place.placements.map(({ id }) => id).filter((node) => node.startsWith("town/span"));
    const bridge = compile({ kind: "bridge", thickness: 0.18, ...ends }, 0);
    assert.deepEqual(nodes(bridge), ["town/span/deck"]);
    const graph = requireArchetypeFixture(environmentCompiler.environment.routeGraph(bridge));
    assert.ok(graph.links.length > 0);
    for (const link of graph.links) {
      assert.ok(link.sections.length > 0);
      for (const section of link.sections) assert.equal(section.width, 2);
    }
    const ramp = compile({ kind: "ramp", maximumSlope: 0.1, thickness: 0.3, ...ends }, 1);
    assert.deepEqual(nodes(ramp), ["town/span/deck"]);
    const stairs = compile({ kind: "stairs", steps: 4, ...ends }, 1);
    assert.deepEqual(
      nodes(stairs),
      [1, 2, 3, 4].map((step) => `town/span/step${step}`),
    );
    const tops = walkablePatches(stairs)
      .filter(({ surfaceId }) => surfaceId.startsWith("town/span/step"))
      .map(({ boundary }) => boundary[0]!.y);
    assert.equal(tops.length, 4);
    for (const [step, top] of tops.entries())
      assert.ok(nclose(top, (step + 1) / 4, 1e-9), `${tops}`);
  });

  test("takes one flight of 2 to AutoMovieArchetypeStairs.STEPS steps and refuses others with that range", (): void => {
    const flight = (steps: number) =>
      compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 229, column: 7 },
        id: "town",
        entries: [
          {
            id: "near",
            place: { offset: { x: 0, y: 0, z: 0 } },
            type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 235, column: 13 }, content: {
              type: "mass",
              outline: { type: "rectangle", x: 20, z: 0, width: 1, depth: 1 },
              height: 1,
              finish: { color: "#808080" },
            },
          },
          {
            id: "far",
            place: { offset: { x: 0, y: 1, z: 10 } },
            type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 245, column: 13 }, content: {
              type: "mass",
              outline: { type: "rectangle", x: 20, z: 10, width: 1, depth: 1 },
              height: 1,
              finish: { color: "#808080" },
            },
          },
          {
            id: "span",
            type: "connect", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 254, column: 13 }, content: AutoMovieArchetypeEnvironment.passage({
              kind: "stairs",
              steps,
              from: ["near"],
              to: ["far"],
              color: "#aaa398",
              width: 1,
            }),
          },
        ],
      });
    for (const steps of [2, AutoMovieArchetypeStairs.STEPS]) {
      const result = flight(steps);
      assert.ok(result.success, JSON.stringify(result));
      assert.equal(
        result.value.placements.filter(({ id }) => id.startsWith("town/span/step"))
          .length,
        steps,
      );
    }
    for (const steps of [1, AutoMovieArchetypeStairs.STEPS + 1]) {
      const result = flight(steps);
      assert.ok(!result.success, `${steps} steps admitted`);
      assert.deepEqual(
        result.errors.map(({ path, value }) => [path, value]),
        [["$.entries.span.content.form.steps.count", steps]],
      );
      const [error] = result.errors;
      assert.deepEqual("feasible" in error! && error.feasible, {
        kind: "range",
        minimum: 2,
        maximum: AutoMovieArchetypeStairs.STEPS,
        unit: "",
        whole: true,
      });
    }
  });

  test("fits an opening named as one and lands a plain anchor as it stands", (): void => {
    const hall = AutoMovieArchetypeEnvironment.building({ file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 286, column: 18 }, {
        type: "levels",
        color: "#c1b7a5",
        wallThickness: 0.15,
        slabThickness: 0.18,
        levels: [
          {
            id: "ground",
            height: 2.8,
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
                offset: 0,
                edge: { from: { x: 0, z: 0 }, to: { x: 4, z: 0 } },
                width: 1,
                height: 2.1,
              },
            ],
          },
        ],
      });
    const post = AutoMovieArchetypeEnvironment.building({ file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 310, column: 18 }, {
        type: "exterior",
        color: "#c1b7a5",
        footprint: {
          type: "rectangle",
          value: { x: 20, z: 0, width: 1, depth: 1 },
        },
        height: 1,
      });
    const bridge = (
      from: AutoMovieArchetypeEnvironment.IPassageEndpoint,
      width: number,
    ) =>
      compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 332, column: 7 },
        id: "town",
        entries: [
          { id: "house", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 335, column: 26 }, content: hall },
          {
            id: "far",
            place: { offset: { x: 2, y: 0, z: -4 } },
            type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 339, column: 13 }, content: post,
          },
          {
            id: "span",
            type: "connect", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 343, column: 13 }, content: AutoMovieArchetypeEnvironment.passage({
              kind: "bridge",
              from,
              to: ["far"],
              color: "#aaa398",
              width,
              thickness: 0.18,
            }),
          },
        ],
      });
    const fitted = bridge({ opening: ["house", "ground", "door"] }, 1.2);
    assert.ok(!fitted.success, "a deck wider than the doorway was fitted");
    assert.deepEqual(
      fitted.errors.map(({ path }) => path),
      ["$.entries.span.content.width"],
    );
    for (const from of [
      ["house", "ground", "door"],
      { type: "anchor", anchor: ["house", "ground", "door"] },
    ] as const) {
      const plain = bridge(from, 1.2);
      assert.ok(plain.success, plain.success ? "" : JSON.stringify(plain.errors));
      assert.deepEqual(
        environmentAnchor(plain.value, "span", "from").position,
        environmentAnchor(plain.value, "house", "ground", "door").position,
      );
    }
  });

  test("refuses an opening end whose anchor is no opening", (): void => {
    const hall = AutoMovieArchetypeEnvironment.building({ file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 362, column: 18 }, {
        type: "levels",
        color: "#c1b7a5",
        wallThickness: 0.15,
        slabThickness: 0.18,
        levels: [
          {
            id: "ground",
            height: 2.8,
            rooms: {
              hall: {
                type: "rectangle",
                value: { x: 0, z: 0, width: 4, depth: 4 },
              },
            },
          },
        ],
      });
    const post = AutoMovieArchetypeEnvironment.building({ file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 376, column: 18 }, {
        type: "exterior",
        color: "#c1b7a5",
        footprint: {
          type: "rectangle",
          value: { x: 20, z: 0, width: 1, depth: 1 },
        },
        height: 1,
      });
    const result = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 398, column: 20 },
      id: "town",
      entries: [
        { id: "house", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 401, column: 24 }, content: hall },
        { id: "far", place: { offset: { x: 2, y: 0, z: -4 } }, type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 402, column: 64 }, content: post },
        {
          id: "span",
          type: "connect", location: { file: "src/environments/AutoMovieArchetypeEnvironment.passage.test.ts", line: 405, column: 11 }, content: AutoMovieArchetypeEnvironment.passage({
            kind: "bridge",
            from: { opening: ["house", "ground", "hall"] },
            to: ["far"],
            color: "#aaa398",
            width: 0.8,
            thickness: 0.18,
          }),
        },
      ],
    });
    assert.ok(!result.success, "a room was taken for an opening");
    assert.deepEqual(
      result.errors.map(({ path, value }) => [path, value]),
      [["$.entries.span.content.from", ["house", "ground", "hall"]]],
    );
  });
});
