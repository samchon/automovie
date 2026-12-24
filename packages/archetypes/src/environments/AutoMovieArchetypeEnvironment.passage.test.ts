import { environmentAnchor } from "../internal/test/archetypes/environmentAnchor";
import { environmentCompiler } from "../internal/test/archetypes/environmentCompiler";
import { walkablePatches } from "../internal/test/archetypes/walkablePatches";
import { compileEnvironment } from "../internal/test/archetypes/compileEnvironment";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { requireDrawnFaults } from "../executable/cases/internal/requireDrawnFaults";

/** Two small blocks, `near` and `far`, with a passage between their origins. */
function span(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  props: AutoMovieArchetypeEnvironment.IPassageProps,
) {
  const post = AutoMovieArchetypeEnvironment.building(undefined, {
      type: "exterior",
      color: "#c1b7a5",
      footprint: {
        type: "rectangle",
        value: { x: 20, z: 0, width: 1, depth: 1 },
      },
      height: 1,
    });
  return compileEnvironment({
    id: "town",
    entries: [
      { id: "near", place: { offset: from }, type: "place", content: post },
      { id: "far", place: { offset: to }, type: "place", content: post },
      { id: "span", type: "connect", content: AutoMovieArchetypeEnvironment.passage(props) },
    ],
  });
}

const ENDS = { from: ["near"], to: ["far"], color: "#aaa398", width: 1 } as const;
const DECK = { ...ENDS, thickness: 0.18 } as const;
const GROUND: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
const RAISED: IAutoMovieVector3 = { x: 0, y: 1, z: 4 };

describe("AutoMovieArchetypeEnvironment.passage faults", (): void => {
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
    test(`reports ${name} at its ${field}`, (): void => {
      const result = span(GROUND, to, props);
      const faults = requireDrawnFaults(result);
      assert.deepEqual(
        faults.map(({ path }) => path),
        [`$.entries.span.content.${field}`],
        faults.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
      );
    });
  }

  test("meets an opening square and reports an oblique approach", (): void => {
    // The doorway stands at (2, 0, 0) in the wall that faces -Z.
    const hall = AutoMovieArchetypeEnvironment.building(undefined, {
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
    const post = AutoMovieArchetypeEnvironment.building(undefined, {
        type: "exterior",
        color: "#c1b7a5",
        footprint: {
          type: "rectangle",
          value: { x: 20, z: 0, width: 1, depth: 1 },
        },
        height: 1,
      });
    const bridge = (x: number) =>
      compileEnvironment({
        id: "town",
        entries: [
          { id: "house", type: "place", content: hall },
          {
            id: "far",
            place: { offset: { x, y: 0, z: -4 } },
            type: "place", content: post,
          },
          {
            id: "span",
            type: "connect", content: AutoMovieArchetypeEnvironment.passage({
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
    const faults = requireDrawnFaults(oblique);
    assert.deepEqual(
      faults.map(({ path }) => path),
      ["$.entries.span.content.from"],
    );
    assert.match(faults[0]!.reason, /degrees off square/);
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
      type: "place" as const,
      content: {
        type: "mass" as const,
        outline: { type: "rectangle" as const, x: 20, z: 0, width: 1, depth: 1 },
        height: 1,
        finish: { color: "#808080" },
      },
    });
    const result = compileEnvironment({
      id: "town",
      entries: [
        post("near", 0, 0),
        post("far", 10, height),
        { id: "span", type: "connect", content: AutoMovieArchetypeEnvironment.passage(props) },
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

  test("takes one flight of as many steps as its author states", (): void => {
    const flight = (steps: number) =>
      compileEnvironment({
        id: "town",
        entries: [
          {
            id: "near",
            place: { offset: { x: 0, y: 0, z: 0 } },
            type: "place", content: {
              type: "mass",
              outline: { type: "rectangle", x: 20, z: 0, width: 1, depth: 1 },
              height: 1,
              finish: { color: "#808080" },
            },
          },
          {
            id: "far",
            place: { offset: { x: 0, y: 1, z: 10 } },
            type: "place", content: {
              type: "mass",
              outline: { type: "rectangle", x: 20, z: 10, width: 1, depth: 1 },
              height: 1,
              finish: { color: "#808080" },
            },
          },
          {
            id: "span",
            type: "connect", content: AutoMovieArchetypeEnvironment.passage({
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
    for (const steps of [1, 2, 26]) {
      const result = flight(steps);
      assert.ok(result.success, JSON.stringify(result));
      assert.equal(
        result.value.placements.filter(({ id }) => id.startsWith("town/span/step"))
          .length,
        steps,
      );
    }
  });

  test("fits an opening named as one and lands a plain anchor as it stands", (): void => {
    const hall = AutoMovieArchetypeEnvironment.building(undefined, {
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
    const post = AutoMovieArchetypeEnvironment.building(undefined, {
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
      compileEnvironment({
        id: "town",
        entries: [
          { id: "house", type: "place", content: hall },
          {
            id: "far",
            place: { offset: { x: 2, y: 0, z: -4 } },
            type: "place", content: post,
          },
          {
            id: "span",
            type: "connect", content: AutoMovieArchetypeEnvironment.passage({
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
    const faults = requireDrawnFaults(fitted);
    assert.deepEqual(
      faults.map(({ path }) => path),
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

  test("reports an opening end whose anchor is no opening", (): void => {
    const hall = AutoMovieArchetypeEnvironment.building(undefined, {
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
    const post = AutoMovieArchetypeEnvironment.building(undefined, {
        type: "exterior",
        color: "#c1b7a5",
        footprint: {
          type: "rectangle",
          value: { x: 20, z: 0, width: 1, depth: 1 },
        },
        height: 1,
      });
    const result = compileEnvironment({
      id: "town",
      entries: [
        { id: "house", type: "place", content: hall },
        { id: "far", place: { offset: { x: 2, y: 0, z: -4 } }, type: "place", content: post },
        {
          id: "span",
          type: "connect", content: AutoMovieArchetypeEnvironment.passage({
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
    const faults = requireDrawnFaults(result);
    assert.deepEqual(
      faults.map(({ path, value }) => [path, value]),
      [["$.entries.span.content.from", ["house", "ground", "hall"]]],
    );
  });
});
