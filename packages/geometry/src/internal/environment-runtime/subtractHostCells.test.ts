import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieRigidTransform,
  IAutoMovieSolidCombination,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySolid } from "../../geometry/solid/AutoMovieGeometrySolid";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { solidHullMass } from "../physical-mass-properties/solidHullMass";
import { prepareLocalPoint, preparePoint } from "../rigid-transforms/rigidTransform";
import { prepareAxisAngle } from "../rotation/quaternion";
import { digestTestContent } from "../test/model/digestTestContent";
import { boxCorners, dot, mean, scale } from "../vectors/vector3";
import { environmentFrame } from "./environmentFrame";
import { environmentLayout } from "./environmentLayout";
import { subtractHostCells } from "./subtractHostCells";

type Point = IAutoMovieVector3;
type Tuple = readonly [x: number, y: number, z: number];
type Tool = readonly [min: Tuple, max: Tuple];

const ID = "set/block/facade";
const SIZE = 8;
const point = ([x, y, z]: Tuple): Point => ({ x, y, z });
const cornersOf = ([min, max]: Tool): Point[] => boxCorners(point(min), point(max));

/** Cut a cube that stands on [0, 8] along each axis of its frame. */
function cut(tools: readonly (readonly Point[])[], frame: IAutoMovieRigidTransform = environmentFrame()) {
  const faults: string[] = [];
  const state = environmentLayout({
    scope: [], models: { next: new Map() }, source: { type: "environment", id: "set", frame, entries: [{
      id: "block", type: "place", content: { type: "mass", height: SIZE, finish: { color: "#777777" },
        outline: { type: "rectangle", x: 0, z: 0, width: SIZE, depth: SIZE } },
    }] },
  }, digestTestContent, (fault) => { faults.push(fault.message); });
  assert.deepEqual(faults, []);
  const before = state.collisions.filter(({ entryId }) => entryId === ID);
  assert.equal(before.length, 1);
  const placements = [...state.layout.placements];
  const world = preparePoint(frame);
  subtractHostCells(state, placements, new Map([[ID, tools.map((points) => points.map(world))]]));
  const cells = state.collisions.filter(({ entryId }) => entryId === ID);
  return {
    before: before[0]!, cells, state,
    placement: placements.find(({ id }) => id === ID)!,
    parts: state.drawings.find(({ placement }) => placement === ID)!.model.parts,
  };
}

function volumeOf(cells: readonly IAutoMovieEnvironmentCollisionShape[]): number {
  let sum = 0;
  for (const { geometry } of cells) {
    if (geometry.kind === "box") sum += 8 * geometry.halfExtents.x * geometry.halfExtents.y * geometry.halfExtents.z;
    else {
      assert.ok(geometry.kind === "hull");
      sum += solidHullMass(buildPhysicalHullFaces(geometry.points))!.volume;
    }
  }
  return sum;
}

/** How many cells hold a point strictly inside. */
function prepareCount(cells: readonly IAutoMovieEnvironmentCollisionShape[]): (p: Point) => number {
  const inside = cells.map(({ frame, geometry }) => {
    const local = prepareLocalPoint(frame);
    if (geometry.kind === "box") {
      const { x, y, z } = geometry.halfExtents;
      return (p: Point): boolean => {
        const q = local(p);
        return Math.abs(q.x) < x && Math.abs(q.y) < y && Math.abs(q.z) < z;
      };
    }
    assert.ok(geometry.kind === "hull");
    const { faces } = buildPhysicalHullFaces(geometry.points);
    return (p: Point): boolean => {
      const q = local(p);
      return faces.every(({ normal, offset }) => dot(normal, q) < offset);
    };
  });
  return (p) => inside.filter((holds) => holds(p)).length;
}

/** The Boolean of the same boxes, which joins the tools and cancels common faces. */
function combine(tools: readonly Tool[]): IAutoMovieSolidCombination.IAnswer<IAutoMovieSolidCombination.IReader> {
  const operands: Record<string, IAutoMovieSolidCombination.IBox> = {
    host: { type: "box", min: [0, 0, 0], max: [SIZE, SIZE, SIZE] },
  };
  for (const [i, [min, max]] of tools.entries()) operands["tool" + i] = { type: "box", min, max };
  return AutoMovieGeometrySolid.prepare({
    operands, deviation: 0.001,
    term: { type: "difference", children: Object.keys(operands).map((name) => ({ type: "operand", name })) },
  });
}

/** The middle of each cell into which the planes of all boxes divide the space round the host. */
function middles(tools: readonly Tool[]): Tuple[] {
  const [xs, ys, zs] = [0, 1, 2].map((axis) => {
    const planes = [...new Set([-2, 0, SIZE, SIZE + 4, ...tools.flatMap(([min, max]) => [min[axis]!, max[axis]!])])]
      .sort((a, b) => a - b);
    return planes.slice(1).map((high, i) => (planes[i]! + high) / 2);
  });
  return xs!.flatMap((x) => ys!.flatMap((y) => zs!.map((z): Tuple => [x, y, z])));
}

describe("subtractHostCells", () => {
  // Volumes, pieces and handles follow from the drawings of the boxes.
  const cases: readonly {
    readonly name: string;
    readonly tools: readonly Tool[];
    readonly volume: number;
    readonly components: number;
    readonly handles: number;
  }[] = [
    { name: "a corner bitten off", tools: [[[4, 4, 4], [10, 10, 10]]], volume: 448, components: 1, handles: 0 },
    { name: "a blind pocket flush with the top", tools: [[[2, 4, 2], [6, 8, 6]]], volume: 448, components: 1, handles: 0 },
    { name: "a notch flush with a side", tools: [[[2, 0, -1], [6, 4, 9]]], volume: 384, components: 1, handles: 0 },
    { name: "an enclosed void", tools: [[[2, 2, 2], [4, 4, 4]]], volume: 504, components: 1, handles: 0 },
    { name: "a slot that parts the host", tools: [[[3, -1, -1], [5, 9, 9]]], volume: 384, components: 2, handles: 0 },
    { name: "a hole through the host", tools: [[[2, 2, -1], [4, 5, 9]]], volume: 464, components: 1, handles: 1 },
    { name: "two holes apart", tools: [[[1, 1, -1], [3, 3, 9]], [[5, 1, -1], [7, 3, 9]]], volume: 448, components: 1, handles: 2 },
    { name: "one hole of two overlapping tools", tools: [[[2, 2, -1], [5, 5, 9]], [[4, 4, -1], [6, 6, 9]]], volume: 416, components: 1, handles: 1 },
    { name: "one hole of two tools with a common face", tools: [[[2, 2, -1], [4, 6, 9]], [[4, 2, -1], [6, 6, 9]]], volume: 384, components: 1, handles: 1 },
    { name: "a tool repeated", tools: [[[4, 4, 4], [10, 10, 10]], [[4, 4, 4], [10, 10, 10]]], volume: 448, components: 1, handles: 0 },
  ];
  const turned: IAutoMovieRigidTransform = {
    position: { x: 3, y: 1, z: -2 }, rotation: prepareAxisAngle({ x: 0, y: 1, z: 0 })(30),
  };

  test.each(cases)("leaves the solid of the full Boolean for $name", ({ tools, volume, components, handles }) => {
    const joined = combine(tools);
    assert.ok(joined.success, JSON.stringify(joined.success ? [] : joined.errors));
    const { result, contains } = joined.value;
    assert.deepEqual([result.components, result.handles], [components, handles]);
    assert.ok(Math.abs(result.volume - volume) < 1e-9);
    const places = middles(tools);

    // Eight corners take the exact intervals. A ninth point inside changes no solid but asks for planes.
    const corners = tools.map(cornersOf);
    const general = corners.map((points) => [...points, mean(points)]);
    for (const [points, frame, error] of [
      [corners, environmentFrame(), 0],
      [general, environmentFrame(), 1e-9],
      [corners, turned, 1e-9],
      [general, turned, 1e-9],
    ] as const) {
      const { cells, parts, placement } = cut(points, frame);
      assert.ok(Math.abs(volumeOf(cells) - volume) <= error);
      assert.deepEqual(parts.map(({ id }) => id), cells.map(({ partId }) => partId));
      assert.deepEqual(placement.anchoredParts, cells.map(({ partId }) => partId));
      const count = prepareCount(cells);
      const world = preparePoint(frame);
      for (const place of places)
        assert.equal(count(world(point(place))), contains(place) ? 1 : 0, JSON.stringify(place));
    }
  });

  test("keeps the host itself where a tool only touches it or stands apart", () => {
    for (const tool of [
      [[8, 2, 2], [10, 4, 4]], [[2, -3, 2], [4, 0, 4]], [[8, 8, 8], [9, 9, 9]], [[10, 2, 2], [12, 4, 4]],
    ] satisfies Tool[]) {
      const joined = combine([tool]);
      assert.ok(joined.success);
      assert.ok(Math.abs(joined.value.result.volume - 512) < 1e-9);
      const points = cornersOf(tool);
      for (const shape of [points, [...points, mean(points)]]) {
        const { before, cells } = cut([shape]);
        assert.equal(cells.length, 1);
        assert.equal(cells[0], before);
      }
    }
  });

  test("leaves no solid, drawing or extent where the tools cover the host", () => {
    const halves: Tool[] = [[[-1, -1, -1], [4, 9, 9]], [[4, -1, -1], [9, 9, 9]]];
    const joined = combine(halves);
    assert.ok(!joined.success);
    assert.match(joined.errors[0]!.reason, /empty/);
    const corners = halves.map(cornersOf);
    for (const points of [corners, corners.map((row) => [...row, mean(row)])]) {
      const { cells, parts, placement, state } = cut(points);
      assert.deepEqual([cells, parts, placement.anchoredParts], [[], [], []]);
      assert.equal(placement.bounds, null);
      assert.equal(state.extents!.has(ID), false);
      assert.deepEqual(state.sweeps.obstacles.filter(({ node }) => node === ID), []);
    }
  });

  test("puts the walls of a small hole on its planes in a wide host", () => {
    // The corners of a plane one millimetre wide stand metres from the ends of each edge, so the
    // rounding of a determinant is far greater than its share of the way.
    const side = 2 ** -10;
    const low: Tuple = [4.1, 3.7, 2.3];
    const high: Tuple = [low[0] + side, low[1] + side, low[2] + side];
    const points = cornersOf([low, high]);
    const { cells } = cut([[...points, mean(points)]]);
    assert.ok(cells.length > 1);
    for (const { frame, geometry } of cells) {
      assert.ok(geometry.kind === "box" || geometry.kind === "hull");
      const vertices = geometry.kind === "box"
        ? boxCorners(scale(geometry.halfExtents, -1), geometry.halfExtents) : geometry.points;
      for (const vertex of vertices.map(preparePoint(frame)))
        for (const [i, axis] of (["x", "y", "z"] as const).entries()) {
          const planes = [0, SIZE, low[i]!, high[i]!];
          const gap = Math.min(...planes.map((plane) => Math.abs(plane - vertex[axis])));
          assert.ok(gap < 1e-13, axis + " is off by " + gap);
        }
    }
    assert.ok(Math.abs(volumeOf(cells) - (512 - side ** 3)) < 1e-10);
  });

  test("cuts along a face whose first corners lie almost on one line", () => {
    // The sixth corner of the bottom stands out by `bend` along it and by `sink` below it, which
    // is less than the weld distance. A plane through it and the two corners beside it climbs by
    // sink / bend, 2^-14, and leaves a wedge of 6 * 4 * 4 * 2^-14 / 2 cubic metres in the hole.
    const bend = 2 ** -24;
    const sink = 2 ** -38;
    const points = [...cornersOf([[2, 2, 1], [6, 6, 7]]), { x: 6 + bend, y: 2 - sink, z: 4 }];
    const { faces } = buildPhysicalHullFaces(points, false);
    const bottom = faces.find(({ normal }) => normal.y < -0.5)!;
    assert.equal(bottom.loop.length, 5);
    const { cells } = cut([points]);
    // The corner adds a pyramid on the side of 24 square metres.
    assert.ok(Math.abs(volumeOf(cells) - (512 - 96 - 8 * bend)) < 1e-7);
    const count = prepareCount(cells);
    assert.equal(count({ x: 2.25, y: 2 + 2 ** -13, z: 4 }), 0);
    assert.equal(count({ x: 2.25, y: 2 - 2 ** -13, z: 4 }), 1);
  });
});
