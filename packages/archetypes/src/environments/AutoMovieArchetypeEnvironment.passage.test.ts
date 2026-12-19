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
  for (const [name, to, props, field] of [
    ["a bridge between unlevel landings", RAISED, { kind: "bridge", ...ENDS }, "to"],
    [
      "a ramp steeper than its maximum slope",
      RAISED,
      { kind: "ramp", maximumSlope: 1 / 8, ...ENDS },
      "form.maximumSlope",
    ],
    [
      "a ramp of no maximum slope",
      RAISED,
      { kind: "ramp", maximumSlope: 0, ...ENDS },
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
    ["a deck of no width", AHEAD, { kind: "bridge", ...ENDS, width: 0 }, "width"],
    ["a deck of no thickness", AHEAD, { kind: "bridge", thickness: 0, ...ENDS }, "form.thickness"],
    ["a deck of no headroom", AHEAD, { kind: "bridge", clearHeight: 0, ...ENDS }, "headroom"],
    [
      "landings at one plan position",
      { x: 0, y: 0.4, z: 0 },
      { kind: "ramp", ...ENDS },
      "to",
    ],
  ] as const) {
    test(`refuses ${name} at its ${field}`, (): void => {
      const result = span(GROUND, to, props);
      assert.ok(!result.success, "admitted");
      assert.deepEqual(
        result.errors.map(({ path }) => path),
        [`entries.span.content.${field}`],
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
    assert.deepEqual(
      oblique.errors.map(({ path }) => path),
      ["entries.span.content.from"],
    );
    assert.match(oblique.errors[0]!.reason, /degrees off square/);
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

describe("AutoMovieArchetypeEnvironment.passage spans", (): void => {
  test("reads an end by its name, as an anchor or as an opening that it fits", (): void => {
    const span = (from: AutoMovieArchetypeEnvironment.IPassageEndpoint) =>
      AutoMovieArchetypeEnvironment.passage({
        kind: "bridge",
        from,
        to: "far",
        width: 2,
      });
    assert.deepEqual(span({ type: "anchor", anchor: "near" }), span("near"));
    assert.deepEqual(span("near").fit, []);
    assert.equal(span("near").from, "near");
    assert.deepEqual(span({ opening: "near" }), {
      ...span("near"),
      fit: ["from"],
    });
  });
  function compile(
    props: AutoMovieArchetypeEnvironment.IPassageProps,
    height: number,
  ) {
    const post = (id: string, z: number, y: number) => ({
      id,
      place: { offset: { x: 0, y, z } },
      content: {
        type: "mass" as const,
        outline: { type: "rectangle" as const, x: 20, z: 0, width: 1, depth: 1 },
        height: 1,
        finish: { color: "#808080" },
      },
    });
    const result = AutoMovieArchetypeEnvironment.create({
      id: "town",
      entries: [
        post("near", 0, 0),
        post("far", 10, height),
        { id: "span", content: AutoMovieArchetypeEnvironment.passage(props) },
      ],
    });
    if (!result.success)
      assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
    return result.value;
  }

  test("spans two landings as a deck, a slope or steps", (): void => {
    const ends = { from: "near", to: "far", width: 2 } as const;
    const nodes = (place: ReturnType<typeof compile>): string[] =>
      place.stage.set.map(({ node }) => node).filter((node) => node.startsWith("town/span"));
    const bridge = compile({ kind: "bridge", ...ends }, 0);
    assert.deepEqual(nodes(bridge), ["town/span/deck"]);
    assert.equal(bridge.runtime.world.routes[0]!.allowedFormationWidth, 2);
    const ramp = compile({ kind: "ramp", maximumSlope: 0.1, thickness: 0.3, ...ends }, 1);
    assert.deepEqual(nodes(ramp), ["town/span/deck"]);
    const stairs = compile({ kind: "stairs", steps: 4, ...ends }, 1);
    assert.deepEqual(
      nodes(stairs),
      [1, 2, 3, 4].map((step) => `town/span/step${step}`),
    );
    const tops = stairs.stage.space!.surfaces
      .filter(({ id }) => id.startsWith("town/span/step"))
      .map(({ anchor }) => anchor!.y);
    for (const [step, top] of tops.entries())
      assert.ok(nclose(top, (step + 1) / 4, 1e-9), `${tops}`);
  });

  test("takes one flight of 2 to AutoMovieArchetypeStairs.STEPS steps and refuses others with that range", (): void => {
    const flight = (steps: number) =>
      AutoMovieArchetypeEnvironment.create({
        id: "town",
        entries: [
          {
            id: "near",
            place: { offset: { x: 0, y: 0, z: 0 } },
            content: {
              type: "mass",
              outline: { type: "rectangle", x: 20, z: 0, width: 1, depth: 1 },
              height: 1,
              finish: { color: "#808080" },
            },
          },
          {
            id: "far",
            place: { offset: { x: 0, y: 1, z: 10 } },
            content: {
              type: "mass",
              outline: { type: "rectangle", x: 20, z: 10, width: 1, depth: 1 },
              height: 1,
              finish: { color: "#808080" },
            },
          },
          {
            id: "span",
            content: AutoMovieArchetypeEnvironment.passage({
              kind: "stairs",
              steps,
              from: "near",
              to: "far",
              width: 1,
            }),
          },
        ],
      });
    for (const steps of [2, AutoMovieArchetypeStairs.STEPS]) {
      const result = flight(steps);
      assert.ok(result.success, JSON.stringify(result));
      assert.equal(
        result.value.stage.set.filter(({ node }) => node.startsWith("town/span/step"))
          .length,
        steps,
      );
    }
    for (const steps of [1, AutoMovieArchetypeStairs.STEPS + 1]) {
      const result = flight(steps);
      assert.ok(!result.success, `${steps} steps admitted`);
      assert.deepEqual(
        result.errors.map(({ path, value }) => [path, value]),
        [["entries.span.content.form.steps.count", steps]],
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
    const bridge = (
      from: AutoMovieArchetypeEnvironment.IPassageEndpoint,
      width: number,
    ) =>
      AutoMovieArchetypeEnvironment.create({
        id: "town",
        entries: [
          { id: "house", content: hall },
          {
            id: "far",
            place: { offset: { x: 2, y: 0, z: -4 } },
            content: post,
          },
          {
            id: "span",
            content: AutoMovieArchetypeEnvironment.passage({
              kind: "bridge",
              from,
              to: "far",
              width,
            }),
          },
        ],
      });
    const fitted = bridge({ opening: "house/ground/door" }, 1.2);
    assert.ok(!fitted.success, "a deck wider than the doorway was fitted");
    assert.deepEqual(
      fitted.errors.map(({ path }) => path),
      ["entries.span.content.width"],
    );
    for (const from of [
      "house/ground/door",
      { type: "anchor", anchor: "house/ground/door" },
    ] as const) {
      const plain = bridge(from, 1.2);
      assert.ok(plain.success, plain.success ? "" : JSON.stringify(plain.errors));
      assert.deepEqual(
        plain.value.anchors["span/from"]!.translation,
        plain.value.anchors["house/ground/door"]!.translation,
      );
    }
  });

  test("refuses an opening end whose anchor is no opening", (): void => {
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
    const result = AutoMovieArchetypeEnvironment.create({
      id: "town",
      entries: [
        { id: "house", content: hall },
        { id: "far", place: { offset: { x: 2, y: 0, z: -4 } }, content: post },
        {
          id: "span",
          content: AutoMovieArchetypeEnvironment.passage({
            kind: "bridge",
            from: { opening: "house/ground/hall" },
            to: "far",
            width: 0.8,
          }),
        },
      ],
    });
    assert.ok(!result.success, "a room was taken for an opening");
    assert.deepEqual(
      result.errors.map(({ path, value }) => [path, value]),
      [["entries.span.content.from", "house/ground/hall"]],
    );
  });
});
