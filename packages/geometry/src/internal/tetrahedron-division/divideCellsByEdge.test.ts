import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryQuaternion as Q } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { createRandom } from "../counter-random/createRandom";
import type { IDivideCells } from "./IDivideCells";
import { divideCellsByEdge } from "./divideCellsByEdge";

type Edge = readonly [IAutoMovieVector3, IAutoMovieVector3];
const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const NONE: Uint32Array = new Uint32Array(0);

/** A block of cubes of the edge length 1 from the origin, six tetrahedra each around the diagonal of the cube. */
function block(nx: number, ny: number, nz: number): { readonly cells: Uint32Array; readonly rest: Float64Array } {
  const point = (x: number, y: number, z: number): number => x + (nx + 1) * (y + (ny + 1) * z);
  const rest: number[] = [], cells: number[] = [];
  for (let z = 0; z <= nz; ++z) for (let y = 0; y <= ny; ++y) for (let x = 0; x <= nx; ++x) rest.push(x, y, z);
  for (let z = 0; z < nz; ++z) for (let y = 0; y < ny; ++y) for (let x = 0; x < nx; ++x)
    for (const [a, b] of [[0, 1], [1, 2], [2, 0], [1, 0], [2, 1], [0, 2]] as const) {
      const one = [x, y, z], two = [x, y, z];
      one[a]! += 1;
      two[a]! += 1;
      two[b]! += 1;
      const corners = [point(x, y, z), point(one[0]!, one[1]!, one[2]!), point(two[0]!, two[1]!, two[2]!), point(x + 1, y + 1, z + 1)];
      // The first three walk round each axis the right way, the last three the other way.
      cells.push(...((b - a + 3) % 3 === 1 ? corners : [corners[0]!, corners[2]!, corners[1]!, corners[3]!]));
    }
  return { cells: Uint32Array.from(cells), rest: Float64Array.from(rest) };
}
const cut = (matter: { readonly cells: Uint32Array; readonly rest: Float64Array }, from: Edge, to: Edge, change: Partial<IDivideCells> = {}): IDivideCells =>
  ({ ...matter, before: matter.rest, after: matter.rest, edge: { from, to }, faces: NONE, front: NONE, ...change });

/** Values of all points after a division, three for each. */
function carry(values: Float64Array, { origins, weights }: IDivideCells.IDivided): Float64Array {
  const made: number[] = Array.from({ length: origins.length / 4 }, (_, point) =>
    [0, 1, 2].map((axis) => [0, 1, 2, 3].reduce((sum, k) => sum + weights[4 * point + k]! * values[3 * origins[4 * point + k]! + axis]!, 0))).flat();
  return Float64Array.from([...values, ...made]);
}
const placeAt = (places: Float64Array, point: number): IAutoMovieVector3 => at(places[3 * point]!, places[3 * point + 1]!, places[3 * point + 2]!);
/** Volume of a cell with the sign of its orientation. */
function volume(places: Float64Array, cells: Uint32Array, cell: number): number {
  const [a, b, c, d] = [0, 1, 2, 3].map((k) => placeAt(places, cells[4 * cell + k]!)) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  return V.dot(V.cross(V.subtract(b, a), V.subtract(c, a)), V.subtract(d, a)) / 6;
}
const triples = (list: Uint32Array): readonly (readonly number[])[] => Array.from({ length: list.length / 3 }, (_, face) => [...list.subarray(3 * face, 3 * face + 3)]);
const pairs = (list: Uint32Array): readonly (readonly number[])[] => Array.from({ length: list.length / 2 }, (_, side) => [...list.subarray(2 * side, 2 * side + 2)]);
const nameOf = (points: readonly number[]): string => [...points].sort((a, b) => a - b).join("/");
const area = (places: Float64Array, faces: Uint32Array): number =>
  triples(faces).reduce((sum, [a, b, c]) => {
    const o = placeAt(places, a!);
    return sum + V.length(V.cross(V.subtract(placeAt(places, b!), o), V.subtract(placeAt(places, c!), o))) / 2;
  }, 0);
/** Cells at each face. */
function around(cells: Uint32Array): Map<string, number[]> {
  const faces: Map<string, number[]> = new Map();
  for (let cell = 0; cell < cells.length / 4; ++cell)
    for (let left = 0; left < 4; ++left) {
      const key = nameOf([0, 1, 2, 3].filter((k) => k !== left).map((k) => cells[4 * cell + k]!));
      faces.set(key, [...(faces.get(key) ?? []), cell]);
    }
  return faces;
}
/** How many bodies are left when the matter parts at some faces. */
function bodies(cells: Uint32Array, parted: Uint32Array): number {
  const own: number[] = Array.from({ length: cells.length / 4 }, (_, cell) => cell);
  const root = (cell: number): number => (own[cell] === cell ? cell : root(own[cell]!));
  const open = new Set(triples(parted).map(nameOf));
  for (const [key, [one, other]] of around(cells)) if (other !== undefined && !open.has(key)) own[root(one!)] = root(other);
  return own.filter((cell, k) => cell === k).length;
}
const near = (actual: number, expected: number, within: number = 1e-9): void => assert.ok(Math.abs(actual - expected) <= within, `${actual} instead of ${expected}`);

/** What holds for each division: volumes, orientation, faces that fit, weights, and the front as the rim of all cuts. */
function check(props: IDivideCells): IDivideCells.IDivided & { readonly places: Float64Array } {
  const divided = divideCellsByEdge(props);
  const places = carry(props.rest, divided);
  const { cells, parents, origins, weights } = divided;
  assert.equal(parents.length, cells.length / 4);
  const sums: number[] = Array.from({ length: props.cells.length / 4 }, () => 0);
  for (const [cell, parent] of parents.entries()) {
    const own = volume(places, cells, cell);
    assert.ok(own * volume(props.rest, props.cells, parent) > 0, "a cell turned over or lost its volume");
    sums[parent]! += own;
    const corners = new Set(props.cells.subarray(4 * parent, 4 * parent + 4));
    for (const corner of cells.subarray(4 * cell, 4 * cell + 4))
      if (corner < props.rest.length / 3) assert.ok(corners.has(corner));
      else for (let k = 0; k < 4; ++k) {
        const made = 4 * (corner - props.rest.length / 3) + k;
        assert.ok(weights[made] === 0 || corners.has(origins[made]!));
      }
  }
  for (const [parent, sum] of sums.entries()) near(sum, volume(props.rest, props.cells, parent), 1e-12);
  for (let made = 0; made < weights.length; made += 4) near(weights[made]! + weights[made + 1]! + weights[made + 2]! + weights[made + 3]!, 1, 1e-14);

  const faces = around(cells);
  const outside = [...faces.values()].filter((own) => own.length === 1).length;
  assert.ok([...faces.values()].every((own) => own.length <= 2));
  // The outside keeps its area: a face without a match within the matter would add to it.
  const skin = (list: Uint32Array, spots: Float64Array): number =>
    area(spots, Uint32Array.from([...around(list)].filter(([, own]) => own.length === 1).flatMap(([key]) => key.split("/").map(Number))));
  assert.ok(outside > 0);
  near(skin(cells, places), skin(props.cells, props.rest));

  const held = [...triples(divided.cut), ...triples(divided.faces)];
  assert.equal(new Set(held.map(nameOf)).size, held.length);
  assert.ok(held.every((face) => faces.get(nameOf(face))?.length === 2));
  const rim: Map<string, number> = new Map();
  for (const [a, b, c] of held) for (const side of [[a!, b!], [b!, c!], [c!, a!]]) rim.set(nameOf(side), (rim.get(nameOf(side)) ?? 0) + 1);
  const skinSides = new Set([...faces].filter(([, own]) => own.length === 1).flatMap(([key]) => {
    const [a, b, c] = key.split("/").map(Number);
    return [nameOf([a!, b!]), nameOf([b!, c!]), nameOf([c!, a!])];
  }));
  assert.deepEqual(pairs(divided.front).map(nameOf).sort(), [...rim].filter(([key, count]) => count % 2 === 1 && !skinSides.has(key)).map(([key]) => key).sort());
  return { ...divided, places };
}
const turn: IAutoMovieQuaternion = Q.prepareAxisAngle(V.normalize(at(1, 2, -1)))(37);

describe("divideCellsByEdge", () => {
  it("parts a block that an edge goes through whole", () => {
    const matter = block(3, 2, 2);
    const { cut: faces, front, places, cells, spread, height } = check(cut(matter, [at(1.3, -1, 3), at(1.3, 3, 3)], [at(1.3, -1, -1), at(1.3, 3, -1)]));
    near(area(places, faces), 4);
    assert.ok([...faces].every((point) => Math.abs(places[3 * point]! - 1.3) < 1e-12));
    assert.equal(front.length, 0);
    assert.equal(bodies(cells, faces), 2);
    near(spread, 0);
    assert.ok(height !== null && height > 0);
  });
  it("goes along the faces of the matter without a new point where it meets them", () => {
    const matter = block(2, 1, 1);
    const { cut: faces, origins, height, cells } = check(cut(matter, [at(1, -1, 3), at(1, 3, 3)], [at(1, -1, -1), at(1, 3, -1)]));
    assert.equal(origins.length, 0);
    assert.equal(height, null);
    assert.equal(faces.length, 6);
    assert.equal(bodies(cells, faces), 2);
  });
  it("ends inside a cell where the edge ends, and the matter around it holds together", () => {
    const matter = block(3, 2, 2);
    const { cut: faces, front, places, cells } = check(cut(matter, [at(1.3, -1, 3), at(1.3, 0.7, 3)], [at(1.3, -1, 1.2), at(1.3, 0.7, 1.2)]));
    near(area(places, faces), 0.7 * 0.8);
    assert.equal(bodies(cells, faces), 1);
    // The rim inside the matter is the edge itself and the way of its end.
    near(pairs(front).reduce((sum, [a, b]) => sum + V.length(V.subtract(placeAt(places, a!), placeAt(places, b!))), 0), 0.7 + 0.8);
    for (const point of front) near(Math.min(Math.abs(places[3 * point + 2]! - 1.2), Math.abs(places[3 * point + 1]! - 0.7)), 0);
  });
  it("joins the parts of two steps without a gap, also around a bend", () => {
    const matter = block(3, 2, 2);
    const [begin, middle, end]: readonly Edge[] = [
      [at(1.3, -1, 3), at(1.3, 3, 3)],
      [at(1.3, -1, 1.1), at(1.3, 3, 1.1)],
      [at(2.4, -1, -0.5), at(2.4, 3, -0.5)],
    ];
    const one = check(cut(matter, begin!, middle!));
    assert.equal(bodies(one.cells, one.cut), 1);
    const next = { cells: one.cells, rest: one.places };
    const two = check(cut(next, middle!, end!, { faces: one.cut, front: one.front }));
    assert.equal(two.front.length, 0);
    assert.equal(bodies(two.cells, Uint32Array.from([...two.cut, ...two.faces])), 2);
    near(area(two.places, two.faces), 2 * 0.9);
    // From z = 1.1 down to 0 it goes 1.1 / 1.6 of its way.
    near(area(two.places, two.cut), 2 * (1.1 / 1.6) * Math.sqrt(1.1 ** 2 + 1.6 ** 2));
  });
  it("cuts moving matter where it cuts the same matter at rest", () => {
    const matter = block(2, 2, 2);
    const from: Edge = [at(0.6, -1, 2.7), at(0.7, 1.3, 2.7)], to: Edge = [at(0.6, -1, 0.4), at(0.7, 1.3, 0.4)];
    const still = check(cut(matter, from, to));
    const move = (place: IAutoMovieVector3): IAutoMovieVector3 => V.add(Q.rotateVector(turn, place), at(3, -2, 1));
    const after = Float64Array.from(Array.from({ length: matter.rest.length / 3 }, (_, point) => move(placeAt(matter.rest, point))).flatMap(({ x, y, z }) => [x, y, z]));
    const moved = check(cut(matter, from, [move(to[0]), move(to[1])], { after }));
    near(area(moved.places, moved.cut), area(still.places, still.cut));
    const { x, y, z } = V.normalize(V.cross(V.subtract(to[1], to[0]), V.subtract(from[0], to[0])));
    for (const point of moved.cut) near(V.dot(at(x, y, z), V.subtract(placeAt(moved.places, point), to[0])), 0);
  });
  it("cuts in the rest shape where stretched matter was cut", () => {
    const matter = block(2, 1, 2);
    const stretched = matter.rest.map((value, k) => (k % 3 === 0 ? 2 * value : value));
    const { cut: faces, places, height } = check(cut(matter, [at(1.5, -1, 3), at(1.5, 2, 3)], [at(1.5, -1, -1), at(1.5, 2, -1)], { before: stretched, after: stretched }));
    assert.ok(faces.length > 0 && [...faces].every((point) => Math.abs(places[3 * point]! - 0.75) < 1e-12));
    // The thinnest cell is measured in the rest shape, where none is thicker than a quarter of a cube beside the cut.
    assert.ok(height !== null && height > 0 && height <= 0.25);
  });
  it("turns about a place of the edge and cuts on both sides of it", () => {
    const matter = block(4, 1, 4);
    const slope = 0.2;
    const from: Edge = [at(-3, 0.45, 2.1), at(7, 0.45, 2.1)], to: Edge = [at(-3, 0.45, 2.1 - 5 * slope), at(7, 0.45, 2.1 + 5 * slope)];
    const { cut: faces, places, cells } = check(cut(matter, from, to));
    // Two triangles from the place at x = 2, two metres long and 0.4 high.
    near(area(places, faces), 2 * (2 * 2 * slope) / 2);
    assert.equal(bodies(cells, faces), 1);
  });
  it("keeps what an end sweeps that slides along the edge while the edge turns", () => {
    const matter = block(10, 1, 1);
    const from: Edge = [at(-0.5, 0.35, 0.1), at(9.7, 0.35, 0.1)], to: Edge = [at(-0.5, 0.35, 0.9), at(5.2, 0.35, 0.2)];
    const { cut: faces, places } = check(cut(matter, from, to));
    // The polygon without its strip outside, from x = 0 on.
    const start = 0.9 - (0.7 * 0.5) / 5.7;
    const ring: readonly (readonly [number, number])[] = [[0, 0.1], [9.7, 0.1], [5.2, 0.2], [0, start]];
    const expected = Math.abs(ring.reduce((sum, [x, z], k) => sum + x * ring[(k + 1) % 4]![1] - ring[(k + 1) % 4]![0] * z, 0)) / 2;
    near(area(places, faces), expected);
  });
  it("cuts nothing where the edge goes along itself or stands", () => {
    const matter = block(1, 1, 1);
    const from: Edge = [at(0.3, -1, 0.4), at(0.3, 0.5, 0.4)];
    for (const to of [from, [at(0.3, -0.5, 0.4), at(0.3, 1, 0.4)] as Edge]) {
      const { cells, cut: faces, origins, height, spread } = check(cut(matter, from, to));
      assert.deepEqual(cells, matter.cells);
      assert.deepEqual([faces.length, origins.length, height, spread], [0, 0, null, 0]);
    }
  });
  it("answers the same for each order of the cells and of the ends", () => {
    const matter = block(2, 2, 2);
    const from: Edge = [at(0.4, -1, 2.6), at(0.9, 1.4, 2.8)], to: Edge = [at(0.5, -1, 0.7), at(1.2, 1.3, 0.35)];
    const one = check(cut(matter, from, to));
    const turned: number[] = [];
    for (let cell = matter.cells.length - 4; cell >= 0; cell -= 4) turned.push(...matter.cells.subarray(cell, cell + 4));
    const other = check(cut({ rest: matter.rest, cells: Uint32Array.from(turned) }, [from[1], from[0]], [to[1], to[0]]));
    assert.deepEqual(other.cut, one.cut);
    assert.deepEqual(other.front, one.front);
    assert.deepEqual(other.origins, one.origins);
    assert.equal(other.weights.length, one.weights.length);
    for (const [k, weight] of one.weights.entries()) near(other.weights[k]!, weight, 1e-12);
    assert.equal(other.cells.length, one.cells.length);
  });
  it("tells how far the way of the edge lies beside the flat cut", () => {
    const matter = block(2, 2, 2);
    const { spread } = check(cut(matter, [at(0.9, -1, 3), at(1.1, 3, 3)], [at(1, -1, -1), at(1, 3, -1)]));
    assert.ok(spread > 0 && spread <= 0.2);
  });
  it("holds together what any edge leaves, over many steps", () => {
    const random = createRandom("0011223344556677");
    let drawn = 0;
    const some = (low: number, high: number): number => low + (high - low) * random.float(drawn++);
    for (let trial = 0; trial < 12; ++trial) {
      const matter = block(2, 2, 2);
      let edge: Edge = [at(some(0, 2), some(-1, 1), 2.5), at(some(0, 2), some(1, 3), 2.5)];
      let state: IDivideCells = cut(matter, edge, edge);
      for (let step = 0; step < 4; ++step) {
        const next = edge.map(({ x, y, z }) => at(x + some(-0.3, 0.3), y + some(-0.3, 0.3), z - some(0.2, 0.8))) as [IAutoMovieVector3, IAutoMovieVector3];
        const { cells, places, cut: made, faces, front } = check(cut({ cells: state.cells, rest: state.rest }, edge, next, { faces: state.faces, front: state.front }));
        state = cut({ cells, rest: places }, next, next, { faces: Uint32Array.from([...faces, ...made]), front });
        edge = next;
      }
    }
  });
});
