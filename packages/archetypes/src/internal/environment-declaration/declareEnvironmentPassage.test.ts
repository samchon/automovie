import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { AutoMovieCoreEnvironmentCompiler } from "@automovie/core";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentEntry,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { declareEnvironmentPassage } from "./declareEnvironmentPassage";

/** Two blocks 10 m apart, the second one's roof as high as stated. */
function compile(
  props: AutoMovieArchetypeEnvironment.IPassageProps,
  height: number,
): IAutoMovieCompiledEnvironment {
  const post = (id: string, z: number, y: number): IAutoMovieEnvironmentEntry => ({
    id,
    place: { offset: { x: 0, y, z } },
    content: {
      type: "mass",
      outline: { type: "rectangle", x: 20, z: 0, width: 1, depth: 1 },
      height: 1,
      finish: { color: "#808080" },
    },
  });
  const result = AutoMovieCoreEnvironmentCompiler.compile({
    id: "town",
    entries: [
      post("near", 0, 0),
      post("far", 10, height),
      { id: "span", content: declareEnvironmentPassage(props) },
    ],
  });
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  return result.value;
}

describe("declareEnvironmentPassage", (): void => {
  test("reads an end by its name, as an anchor or as an opening that it fits", (): void => {
    const span = (from: AutoMovieArchetypeEnvironment.IPassageEndpoint) =>
      declareEnvironmentPassage({ kind: "bridge", from, to: "far", width: 2 });
    assert.deepEqual(span({ type: "anchor", anchor: "near" }), span("near"));
    assert.deepEqual(span("near").fit, []);
    assert.equal(span("near").from, "near");
    assert.deepEqual(span({ opening: "near" }), { ...span("near"), fit: ["from"] });
  });

  test("spans two landings as a deck, a slope or steps", (): void => {
    const ends = { from: "near", to: "far", width: 2 } as const;
    const nodes = (place: IAutoMovieCompiledEnvironment): string[] =>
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
    const span = (steps: number) =>
      AutoMovieArchetypeEnvironment.create({
        id: "town",
        entries: [
          { id: "near", place: { offset: { x: 0, y: 0, z: 0 } }, content: POST },
          { id: "far", place: { offset: { x: 0, y: 1, z: 10 } }, content: POST },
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
      const result = span(steps);
      assert.ok(result.success, JSON.stringify(result));
      assert.equal(
        result.value.stage.set.filter(({ node }) => node.startsWith("town/span/step"))
          .length,
        steps,
      );
    }
    for (const steps of [1, AutoMovieArchetypeStairs.STEPS + 1]) {
      const result = span(steps);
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
});

describe("AutoMovieArchetypeEnvironment.passage ends", (): void => {
  /** A hall with a 1 m doorway at (2, 0, 0), and a post ahead of it. */
  const bridge = (from: AutoMovieArchetypeEnvironment.IPassageEndpoint, width: number) =>
    AutoMovieArchetypeEnvironment.create({
      id: "town",
      entries: [
        { id: "house", content: HALL },
        {
          id: "far",
          place: { offset: { x: 2, y: 0, z: -4 } },
          content: POST,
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

  test("fits an opening named as one and lands a plain anchor as it stands", (): void => {
    // Wider than the 1 m doorway: refused when fitted, standing on the anchor when not.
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
      assert.ok(
        plain.success,
        plain.success ? "" : plain.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
      );
      assert.deepEqual(
        plain.value.anchors["span/from"]!.translation,
        plain.value.anchors["house/ground/door"]!.translation,
      );
    }
  });

  test("refuses an opening end whose anchor is no opening", (): void => {
    const result = bridge({ opening: "house/ground/hall" }, 0.8);
    assert.ok(!result.success, "a room was taken for an opening");
    assert.deepEqual(
      result.errors.map(({ path, value }) => [path, value]),
      [["entries.span.content.from", "house/ground/hall"]],
    );
  });
});

const HALL = requireArchetypeFixture(
  AutoMovieArchetypeEnvironment.building({
    type: "levels",
    levels: [
      {
        id: "ground",
        rooms: {
          hall: { type: "rectangle", value: { x: 0, z: 0, width: 4, depth: 4 } },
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

const POST = requireArchetypeFixture(
  AutoMovieArchetypeEnvironment.building({
    type: "exterior",
    footprint: { type: "rectangle", value: { x: 20, z: 0, width: 1, depth: 1 } },
    height: 1,
  }),
);
