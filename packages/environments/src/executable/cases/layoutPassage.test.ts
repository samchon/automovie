import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieEnvironmentFeature, AutoMovieEnvironmentLayout, AutoMovieEnvironmentSite } from "../../index";
import { routeCart } from "../../internal/test/place-changes/routeCart";
import { compileEnvironment } from "./compileEnvironment";
import { environmentAnchor } from "./environmentAnchor";
import { environmentCompiler } from "./environmentCompiler";
import { requireDrawnFaults } from "./requireDrawnFaults";
import { requireFixture } from "./requireFixture";
import { walkablePatches } from "./walkablePatches";

afterAll(() => environmentCompiler.close());

/** A block out of the way, at whose origin a passage lands. */
const POST = {
  type: "mass",
  outline: { type: "rectangle", x: 20, z: 0, width: 1, depth: 1 },
  height: 1,
  finish: { color: "#c1b7a5" },
} as const;

/** Two small blocks, `near` and `far`, with a passage between their origins. */
function span(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  props: AutoMovieEnvironmentFeature.IPassageProps,
) {
  return compileEnvironment({
    id: "town",
    entries: [
      { id: "near", place: { offset: from }, type: "place", content: POST },
      { id: "far", place: { offset: to }, type: "place", content: POST },
      { id: "span", type: "connect", content: AutoMovieEnvironmentFeature.passage(props) },
    ],
  });
}

const ENDS = { from: ["near"], to: ["far"], color: "#aaa398", width: 1 } as const;
const BRIDGE = { type: "bridge", thickness: 0.18 } as const;
const RAMP = { type: "ramp", thickness: 0.18 } as const;
const GROUND: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
const RAISED: IAutoMovieVector3 = { x: 0, y: 1, z: 4 };

test("publishes the stated support in both directions of a passage", () => {
  const read = (support?: AutoMovieEnvironmentFeature.IPassageProps["support"]) => {
    const place = requireFixture(span(GROUND, AHEAD, { ...ENDS, form: BRIDGE, support }));
    const graph = requireFixture(environmentCompiler.environment.routeGraph(place));
    assert.equal(graph.links.length, 2);
    return graph.links.map(({ from, to, length, sections }) => {
      assert.ok(sections.length > 0);
      for (const section of sections) assert.equal(section.support ?? "floor", support ?? "floor");
      const route = environmentCompiler.environment.linkRoute({
        environment: place, from, to, body: routeCart(0.375, 1),
      });
      assert.deepEqual(route.warnings ?? [], []);
      if (support === "none" || support === "holds") {
        assert.ok(!route.success && route.value === null);
        assert.deepEqual(route.errors.map((error) => {
          assert.ok(error.domain === "route");
          return [error.kind, error.support];
        }), [["missing-manner", support]]);
      } else {
        assert.ok(route.success, JSON.stringify(!route.success && route.errors));
        assert.equal(route.value.length, 4);
        assert.deepEqual(route.value.pieces.map((piece) => piece.support), ["floor"]);
      }
      return { from, to, length };
    });
  };
  const floor = read();
  assert.equal(floor[0]!.from, floor[1]!.to);
  assert.deepEqual(read("none"), floor);
  assert.deepEqual(read("holds"), floor);
  assert.deepEqual(read("floor"), floor);
  assert.deepEqual(read(), floor);
});

describe("AutoMovieEnvironmentFeature.passage faults", (): void => {
  /** A solid over the 4 m between the landings, 1 m wide, from its foot to its top. */
  const laid = (part: string, foot: number, top: number) => ({
    path: ["span", part],
    at: [0, foot, 0],
    box: [-0.5, foot, 0, 0.5, top, 4],
  });
  // A deck is 0.18 m deep below its lower end. A step goes down to the lower landing.
  const SLOPE = laid("deck", -0.18, 1);
  for (const [name, to, props, field, value, solid] of [
    ["a bridge between unlevel landings", RAISED, { ...ENDS, form: BRIDGE }, "to", ["far"], SLOPE],
    [
      "a ramp steeper than its maximum slope",
      RAISED,
      { ...ENDS, form: { ...RAMP, maximumSlope: 1 / 8 } },
      "form.maximumSlope",
      1 / 8,
      SLOPE,
    ],
    [
      "a ramp of no maximum slope",
      RAISED,
      { ...ENDS, form: { ...RAMP, maximumSlope: 0 } },
      "form.maximumSlope",
      0,
      SLOPE,
    ],
    ["stairs between level landings", AHEAD, { ...ENDS, form: { type: "stairs", steps: { count: 3 } } }, "to", ["far"], null],
    [
      "stairs of no step",
      RAISED,
      { ...ENDS, form: { type: "stairs", steps: { count: 0 } } },
      "form.steps.count",
      0,
      laid("step1", 0, 1),
    ],
    ["a deck of no width", AHEAD, { ...ENDS, form: BRIDGE, width: 0 }, "width", 0, null],
    ["a deck of no thickness", AHEAD, { ...ENDS, form: { ...BRIDGE, thickness: 0 } }, "form.thickness", 0, null],
    ["a deck of no headroom", AHEAD, { ...ENDS, form: BRIDGE, clearHeight: 0 }, "headroom", 0, laid("deck", -0.18, 0)],
    [
      "landings at one plan position",
      { x: 0, y: 0.4, z: 0 },
      { ...ENDS, form: RAMP },
      "to",
      ["far"],
      null,
    ],
  ] as const) {
    test(`reports ${name} at its ${field}`, (): void => {
      const result = span(GROUND, to, props);
      const faults = requireDrawnFaults(result);
      assert.deepEqual(
        faults.map((fault) => [fault.severity, fault.kind, fault.path, fault.value]),
        [["error", "placement", `$.entries.span.content.${field}`, value]],
        faults.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
      );

      const post = (id: string, { x, y, z }: IAutoMovieVector3) => ({
        path: [id, "facade"],
        at: [x, y, z],
        box: [x + 20, y, z, x + 21, y + 1, z + 1],
      });
      const expected = [post("near", GROUND), post("far", to), ...(solid ? [solid] : [])];
      const { placements } = result.value!;
      assert.deepEqual(placements.map(({ path }) => path), expected.map(({ path }) => path));
      for (const [i, { at, box }] of expected.entries()) {
        const { frame, bounds } = placements[i]!;
        const { position: p, rotation: q } = frame;
        const { min, max } = bounds!;
        const actual = [
          p.x, p.y, p.z, q.x, q.y, q.z, Math.abs(q.w), min.x, min.y, min.z, max.x, max.y, max.z,
        ];
        for (const [k, number] of [...at, 0, 0, 0, 1, ...box].entries())
          assert.ok(nclose(actual[k]!, number, 1e-9), `${placements[i]!.id}: ${actual}`);
      }
      const world = requireFixture(environmentCompiler.environment.collisionWorld(result.value!));
      // The passage itself owns the surface that people walk over its solid.
      const owners = [...expected.map(({ path }) => path), ...(solid ? [["span"]] : [])];
      assert.deepEqual(
        [...new Set([...world.anchored, ...world.movable].map(({ entryId }) => entryId))].sort(),
        owners.map((path) => ["town", ...path].join("/")).sort(),
      );
    });
  }

  test("meets an opening square and reports an oblique approach", (): void => {
    // The doorway stands at (2, 0, 0) in the wall that faces -Z.
    const hall = AutoMovieEnvironmentLayout.building({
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
    const bridge = (x: number) =>
      compileEnvironment({
        id: "town",
        entries: [
          { id: "house", type: "place", content: hall },
          {
            id: "far",
            place: { offset: { x, y: 0, z: -4 } },
            type: "place", content: POST,
          },
          {
            id: "span",
            type: "connect", content: AutoMovieEnvironmentFeature.passage({
              form: BRIDGE,
              from: { opening: ["house", "ground", "door"] },
              to: ["far"],
              color: "#aaa398",
              width: 0.8,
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
      ...ENDS, form: { ...RAMP, maximumSlope: 1 / 8 },
    });
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  });
});

describe("AutoMovieEnvironmentFeature.passage spans", (): void => {
  function compile(
    props: AutoMovieEnvironmentFeature.IPassageProps,
    height: number,
  ) {
    const post = (id: string, z: number, y: number) => ({
      id,
      place: { offset: { x: 0, y, z } },
      type: "place" as const,
      content: POST,
    });
    const result = compileEnvironment({
      id: "town",
      entries: [
        post("near", 0, 0),
        post("far", 10, height),
        { id: "span", type: "connect", content: AutoMovieEnvironmentFeature.passage(props) },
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
    const bridge = compile({ form: BRIDGE, ...ends }, 0);
    assert.deepEqual(nodes(bridge), ["town/span/deck"]);
    const graph = requireFixture(environmentCompiler.environment.routeGraph(bridge));
    assert.ok(graph.links.length > 0);
    for (const link of graph.links) {
      assert.ok(link.sections.length > 0);
      for (const section of link.sections) assert.equal(section.width, 2);
    }
    const ramp = compile({ form: { type: "ramp", maximumSlope: 0.1, thickness: 0.3 }, ...ends }, 1);
    assert.deepEqual(nodes(ramp), ["town/span/deck"]);
    const stairs = compile({ form: { type: "stairs", steps: { count: 4 } }, ...ends }, 1);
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
            type: "connect", content: AutoMovieEnvironmentFeature.passage({
              form: { type: "stairs", steps: { count: steps } },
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

  test("goes over the places and in the direction its author states", (): void => {
    const over = [{ at: ["corner"] }] as const;
    const stated = AutoMovieEnvironmentFeature.passage({ ...ENDS, form: BRIDGE, over, direction: "from-to" });
    assert.deepEqual(stated.over, over);
    assert.equal(stated.direction, "from-to");
    const bank = AutoMovieEnvironmentFeature.terrain({
      width: 2, depth: 2, relief: { type: "plane" }, tolerance: 0.01, finish: POST.finish,
    });
    const read = (owner: Pick<AutoMovieCompiler, "environment">, elbow: boolean) => {
      const space = AutoMovieEnvironmentSite.passage({
        id: "walk",
        entries: [
          { id: "near", type: "place", content: bank },
          { id: "corner", type: "place", content: POST, place: { offset: { x: 3, y: 0, z: 4 } } },
          { id: "far", type: "place", content: bank, place: { offset: { x: 0, y: 0, z: 8 } } },
        ],
        passages: [{
          id: "span",
          passage: {
            ...ENDS, form: BRIDGE, direction: "from-to", clearHeight: 2,
            over: elbow ? over : [],
          },
        }],
      });
      const place = requireFixture(owner.environment.compile(
        AutoMovieEnvironmentLayout.create({ id: "town", entries: [], space }),
      ));
      const graph = requireFixture(owner.environment.routeGraph(place));
      assert.equal(graph.links.length, 1);
      const [link] = graph.links;
      assert.ok(link);
      assert.equal(link.connectorId, "town/span");
      assert.ok(link.sections.every(({ width, height }) => width === 1 && height === 2));
      const points = link.sections.flatMap(({ points }) => points);
      assert.equal(points.some(({ x, z }) => nclose(x, 3, 1e-9) && nclose(z, 4, 1e-9)), elbow);
      const trip = (halfWidth: number, halfHeight: number, reverse = false) =>
        owner.environment.linkRoute({
          environment: place,
          from: reverse ? "town/far" : "town/near",
          to: reverse ? "town/near" : "town/far",
          body: routeCart(halfWidth, halfHeight),
        });
      const result = trip(0.5, 1);
      assert.ok(result.success, JSON.stringify(!result.success && result.errors));
      assert.deepEqual(result.warnings ?? [], []);
      const exact = result.value;
      assert.ok(nclose(exact.length, elbow ? 10 : 8, 1e-9));
      assert.deepEqual(exact.pieces.map(({ connectorId }) => connectorId), ["town/span"]);
      const faults = [trip(0.5, 1, true), trip(0.625, 1), trip(0.5, 1.125)].map((result) => {
        assert.ok(!result.success);
        assert.equal(result.value, null);
        assert.deepEqual(result.warnings ?? [], []);
        return result.errors.map(({ kind, value }) => [kind, value]);
      });
      assert.deepEqual(faults, [[["disconnected", null]], [["width", 1]], [["headroom", 2]]]);
      return { points, exact, faults };
    };
    const before = read(environmentCompiler, true);
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(read(environmentCompiler, false), read(fresh, false));
    assert.deepEqual(read(environmentCompiler, true), before);
  });

  test("fits an opening named as one and lands a plain anchor as it stands", (): void => {
    const hall = AutoMovieEnvironmentLayout.building({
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
    const bridge = (
      from: AutoMovieEnvironmentFeature.IPassageEndpoint,
      width: number,
    ) =>
      compileEnvironment({
        id: "town",
        entries: [
          { id: "house", type: "place", content: hall },
          {
            id: "far",
            place: { offset: { x: 2, y: 0, z: -4 } },
            type: "place", content: POST,
          },
          {
            id: "span",
            type: "connect", content: AutoMovieEnvironmentFeature.passage({
              form: BRIDGE,
              from,
              to: ["far"],
              color: "#aaa398",
              width,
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
    const hall = AutoMovieEnvironmentLayout.building({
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
    const result = compileEnvironment({
      id: "town",
      entries: [
        { id: "house", type: "place", content: hall },
        { id: "far", place: { offset: { x: 2, y: 0, z: -4 } }, type: "place", content: POST },
        {
          id: "span",
          type: "connect", content: AutoMovieEnvironmentFeature.passage({
            form: BRIDGE,
            from: { opening: ["house", "ground", "hall"] },
            to: ["far"],
            color: "#aaa398",
            width: 0.8,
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
