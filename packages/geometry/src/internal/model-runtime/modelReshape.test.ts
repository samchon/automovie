import { nclose } from "@automovie/config";
import type { IAutoMovieCompiledModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assembleTestModel } from "../test/model/assembleTestModel";
import { modelReshape } from "./modelReshape";

/** A pot on the floor, hollow unless stated, with a site on its lip. */
function pot(height: number, radius: number, given: { mass?: number; segments?: number; lip?: string; solid?: true } = {}): IAutoMovieCompiledModel {
  return assembleTestModel({
    id: `pot-${height}-${radius}`, family: "pot", name: "pot", stands: true, dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [{ id: "wall", shape: { type: "tube", segments: given.segments ?? 8, stations: [
      { y: 0, outer: radius, ...(given.solid ? {} : { inner: radius - 0.01 }) },
      { y: height, outer: radius, ...(given.solid ? {} : { inner: radius - 0.01 }) },
    ] } }],
    connections: [], joints: [], materials: [], images: [], fragments: [], lines: [],
    sites: [{ id: given.lip ?? "lip", at: { part: null, offset: { x: radius, y: height } }, width: radius }],
    physics: { mass: given.mass ?? 2, material: "composite" },
  }).model;
}

test("a pot passes from shape to shape, its lip and its wall together", (): void => {
  const shapes = [pot(0.1, 0.1), pot(0.3, 0.06), pot(0.3, 0.12)];
  const { parts, at } = modelReshape(shapes);
  const geometry = parts[0]!.geometry;
  assert.ok(geometry.type === "mesh");
  const { positions, targets } = geometry.mesh;
  assert.equal(targets!.length, 2);
  const base = parts[0]!.transform!.translation.y;

  /** The highest vertex and the widest one at a place, as the weights draw them. */
  function extent(weights: readonly number[]): { top: number; radius: number } {
    let top = 0;
    let radius = 0;
    for (let i = 0; i < positions.length; i += 3) {
      const [x, y, z] = [0, 1, 2].map((k) => positions[i + k]! +
        weights.reduce((sum, w, t) => sum + w * targets![t]!.positions[i + k]!, 0)) as [number, number, number];
      top = Math.max(top, base + y);
      radius = Math.max(radius, Math.hypot(x, z));
    }
    return { top, radius };
  }

  for (const [place, height, radius] of [[0, 0.1, 0.1], [0.5, 0.2, 0.08], [1, 0.3, 0.06], [1.5, 0.3, 0.09], [2, 0.3, 0.12]] as const) {
    const { weights, affordances } = at(place);
    const drawn = extent(weights);
    assert.ok(nclose(drawn.top, height, 1e-12) && nclose(drawn.radius, radius, 1e-12), `${place}`);
    const lip = affordances[0]!;
    assert.ok(nclose(lip.frame.translation.y, height, 1e-12) && nclose(lip.frame.translation.x, radius, 1e-12));
    assert.ok(nclose(lip.width!, radius, 1e-12));
  }
  assert.throws(() => at(2.1));
});

type Point = readonly [number, number, number];

/** A turn about a unit axis after a scale along the own axes, then a move. */
interface IPlacing { axis: Point; angle: number; scale: Point; move: Point }

const cross = (a: Point, b: Point): Point =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const triple = (read: (axis: 0 | 1 | 2) => number): Point => [read(0), read(1), read(2)];
const less = (a: Point, b: Point): Point => triple((axis) => a[axis] - b[axis]);
const unit = (a: Point): Point => {
  const size: number = Math.hypot(...a);
  return [a[0] / size, a[1] / size, a[2] / size];
};

/** The turn by the formula of Rodrigues, without a quaternion. */
function turned({ axis, angle }: IPlacing, p: Point): Point {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const along: number = axis[0] * p[0] + axis[1] * p[1] + axis[2] * p[2];
  const side: Point = cross(axis, p);
  return triple((k) => p[k] * c + side[k] * s + axis[k] * along * (1 - c));
}

function placed(placing: IPlacing, p: Point): Point {
  const { scale, move } = placing;
  const q: Point = turned(placing, triple((axis) => p[axis] * scale[axis]));
  return triple((axis) => q[axis] + move[axis]);
}

/** The pot with one tetrahedron as its only part, each face with corners and a normal of its own. */
function tetrahedron(points: readonly Point[], placing: IPlacing, sources?: readonly number[]): IAutoMovieCompiledModel {
  const model = pot(0.1, 0.1);
  const { axis, angle, scale, move } = placing;
  const s: number = Math.sin(angle / 2);
  return { ...model, parts: [{ ...model.parts[0]!, geometry: { type: "mesh", mesh: {
    positions: FACES.flatMap((face) => face.flatMap((i) => [...points[i]!])),
    normals: FACES.flatMap(([a, b, c]) => {
      const normal: Point = unit(cross(less(points[b]!, points[a]!), less(points[c]!, points[a]!)));
      return [...normal, ...normal, ...normal];
    }),
    uvs: null, indices: null, skin: null,
    ...(sources && { physicalVertices: {
      sources: sources.map((id) => ({ domain: "tetrahedron", id })),
      vertices: FACES.flatMap((face) => face.map((i) => sources.indexOf(i))),
    } }),
  } }, transform: {
    translation: { x: move[0], y: move[1], z: move[2] },
    rotation: { x: axis[0] * s, y: axis[1] * s, z: axis[2] * s, w: Math.cos(angle / 2) },
    scale: { x: scale[0], y: scale[1], z: scale[2] },
  } }] };
}

const FACES = [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]] as const;
const FIRST: readonly Point[] = [[0, 0, 0], [1, 0, 0.1], [0, 1, 0], [0.2, 0, 1]];
const SECOND: readonly Point[] = [[0.1, -0.2, 0], [2, 0.1, 0], [0, 0.5, 0.3], [0, 0, 1.5]];

test("a target drawn in the frame of the first shape stands where the later one does, with its normals", (): void => {
  for (const sign of [1, -1]) {
    const from: IPlacing = { axis: [0, 0.6, 0.8], angle: 0.7, scale: [2 * sign, 0.5, 3], move: [1, -2, 0.5] };
    const to: IPlacing = { axis: [1, 0, 0], angle: -1.1, scale: [0.25, 4 * sign, 1.5], move: [-0.5, 0.25, 3] };
    const { parts } = modelReshape([tetrahedron(FIRST, from), tetrahedron(SECOND, to)]);
    const { geometry } = parts[0]!;
    assert.ok(geometry.type === "mesh");
    const { positions, normals, targets } = geometry.mesh;
    const [target] = targets!;
    for (const [f, face] of FACES.entries()) {
      const corners = face.map((point, k): Point => {
        const at: number = 9 * f + 3 * k;
        const drawn: Point = placed(from, triple((axis) => positions[at + axis]! + target!.positions[at + axis]!));
        const expected: Point = placed(to, SECOND[point]!);
        assert.ok(Math.hypot(...less(drawn, expected)) < 1e-12, `corner ${point}: ${drawn} against ${expected}`);
        return drawn;
      });
      // The face as it is drawn gives the normal, turned over by a reflection.
      const out: Point = unit(cross(less(corners[1]!, corners[0]!), less(corners[2]!, corners[0]!)));
      for (let k: number = 0; k < 3; ++k) {
        const at: number = 9 * f + 3 * k;
        const normal: Point = unit(turned(from, triple((axis) =>
          (normals![at + axis]! + target!.normals![at + axis]!) / from.scale[axis])));
        for (const axis of [0, 1, 2] as const)
          assert.ok(Math.abs(normal[axis] - sign * out[axis]) < 1e-12, `face ${f}: ${normal} against ${out}`);
      }
    }
  }
  const still: IPlacing = { axis: [1, 0, 0], angle: 0, scale: [1, 1, 1], move: [0, 0, 0] };
  assert.throws(() => modelReshape([tetrahedron(FIRST, still), tetrahedron(SECOND, { ...still, scale: [-1, 1, 1] })]), /winding/);
});

test("a table of source points in another order names the same points", (): void => {
  const still: IPlacing = { axis: [1, 0, 0], angle: 0, scale: [1, 1, 1], move: [0, 0, 0] };
  const first = tetrahedron(FIRST, still, [0, 1, 2, 3]);
  const plain = modelReshape([first, tetrahedron(SECOND, still, [0, 1, 2, 3])]);
  const reordered = modelReshape([first, tetrahedron(SECOND, still, [3, 1, 0, 2])]);
  assert.deepEqual(reordered.parts, plain.parts);
  const later = tetrahedron(SECOND, still, [0, 1, 2, 3]);
  const { geometry } = later.parts[0]!;
  assert.ok(geometry.type === "mesh");
  // Two points trade their names, although the table and the triangles stay.
  geometry.mesh.physicalVertices!.vertices = geometry.mesh.physicalVertices!.vertices
    .map((source) => source === 0 ? 1 : source === 1 ? 0 : source);
  assert.throws(() => modelReshape([first, later]), /other physical vertices/);
  assert.throws(() => modelReshape([first, tetrahedron(SECOND, still)]), /other physical vertices/);
});

test("a footprint passes corner to corner, whatever the order and the scale of its frame", (): void => {
  const corner = (x: number, z: number) => ({ x, y: 0, z });
  const stand = (extent: IAutoMovieCompiledModel["affordances"][number]["extent"], scale: Point): IAutoMovieCompiledModel => {
    const model = pot(0.1, 0.1);
    const [site] = model.affordances;
    return { ...model, affordances: [{ ...site!, extent,
      frame: { ...site!.frame, scale: { x: scale[0], y: scale[1], z: scale[2] } } }] };
  };
  const first = stand([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], [1, 1, 1]);
  // The same corners in another order, with a point within them.
  const later = stand([corner(3, 0.5), corner(0, 0), corner(-3, -0.5), corner(-3, 0.5), corner(3, -0.5)], [2, 1, 0.5]);
  const { at } = modelReshape([first, later]);
  const [half] = at(0.5).affordances;
  assert.deepEqual(new Set(half!.extent!.map(({ x, z }) => `${x} ${z}`)),
    new Set(["-2 -0.75", "2 -0.75", "2 0.75", "-2 0.75"]));
  assert.deepEqual(half!.frame.scale, { x: 1.5, y: 1, z: 0.75 });
  assert.deepEqual(at(1).affordances[0]!.extent, later.affordances[0]!.extent);
  assert.deepEqual(at(0.5).affordances, [half]);
  assert.throws(() => modelReshape([first, stand([corner(0, 0), corner(1, 0), corner(0, 1)], [1, 1, 1])]), /support topology/);
});

test("a later shape is the same thing: its mass, vertices, parts and sites", (): void => {
  const first = pot(0.1, 0.1);
  assert.throws(() => modelReshape([first]));
  assert.throws(() => modelReshape([first, pot(0.2, 0.1, { mass: 3 })]), /weighs/);
  // Each sector of a wall is a part of its own, so more sectors are other parts. A solid is one part.
  assert.throws(() => modelReshape([first, pot(0.2, 0.1, { segments: 12 })]), /other parts/);
  assert.throws(() => modelReshape([pot(0.1, 0.1, { solid: true }), pot(0.2, 0.1, { solid: true, segments: 12 })]),
    /other vertices/);
  assert.throws(() => modelReshape([first, pot(0.2, 0.1, { lip: "rim" })]), /sites/);
});
