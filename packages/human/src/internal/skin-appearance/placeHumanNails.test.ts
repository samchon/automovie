import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanNailTexels } from "./IHumanNailTexels";
import { placeHumanNails } from "./placeHumanNails";
import { prepareHumanNailTexels } from "./prepareHumanNailTexels";
import { weighHumanNailMoon } from "./weighHumanNailMoon";

/** Height of the free border of the fixture beside the middle, millimetres. */
const border = (z: number): number => 10 - 0.12 * z * z;

/**
 * A nail that faces forward, 8 mm wide and 10 mm long with an arc for its free
 * border, in a skin. The grid has a step of 1 mm along and across.
 */
function fixture(): { positions: number[]; normals: number[]; indices: number[]; coordinates: number[] } {
  const positions: number[] = [];
  const normals: number[] = [];
  const coordinates: number[] = [];
  const indices: number[] = [];
  for (let y: number = 0; y <= 13; ++y)
    for (let z: number = -6; z <= 6; ++z) {
      // The last row on the nail lies on the border itself.
      const top: number = border(z);
      const on: boolean = Math.abs(z) <= 4 && y < top + 0.5;
      const up: number = on && y + 1 >= top + 0.5 ? top : y;
      positions.push(0, up / 1000, z / 1000);
      normals.push(1, 0, 0);
      coordinates.push(Number(on), up, 0);
    }
  for (let y: number = 0; y < 13; ++y)
    for (let z: number = 0; z < 12; ++z) {
      const a: number = 13 * y + z;
      // The two sides mirror each other, so the border steps down alike on both.
      if (z < 6) indices.push(a, a + 1, a + 14, a, a + 14, a + 13);
      else indices.push(a, a + 1, a + 13, a + 1, a + 14, a + 13);
    }
  return { positions, normals, indices, coordinates };
}

test("the free border of a nail is one place from side to side", (): void => {
  const { positions, normals, indices, coordinates } = fixture();
  const { places, sides, roots } = placeHumanNails(positions, normals, indices, coordinates, Uint8Array.of(0, 1));
  // The skin that touches the nail is placed in the nail's frame as well.
  const near: Set<number> = new Set();
  for (let t: number = 0; t < indices.length; t += 3) {
    const corners: number[] = indices.slice(t, t + 3);
    if (corners.some((v: number): boolean => coordinates[3 * v] === 1)) corners.forEach((v: number) => near.add(v));
  }
  places.forEach((place: number, v: number): void => {
    const [y, z]: [number, number] = [1000 * positions[3 * v + 1]!, 1000 * positions[3 * v + 2]!];
    if (!near.has(v)) assert.equal(place, 0);
    else assert.ok(Math.abs(place - (1 - (border(z) - y) / 10)) < 0.001, `${y} ${z}: ${place}`);
    assert.ok(Math.abs(sides[v]! - (near.has(v) ? ((z / 4) * (z / 4)) : 0)) < 1e-5);
    // The mesh ends at the root of the fixture, so its root has no border.
    assert.ok(Math.abs(roots[v]! - (near.has(v) ? 1 + y / 10 : 0)) < 0.001);
  });
});

test("the sides of a nail stay smooth where its triangles step", (): void => {
  const { positions, normals, indices, coordinates } = fixture();
  // Every second vertex along both sides belongs to the skin.
  for (let v: number = 0; v < positions.length / 3; ++v) {
    const y: number = Math.round(1000 * positions[3 * v + 1]!);
    if (Math.abs(Math.round(1000 * positions[3 * v + 2]!)) === 4 && y % 2 === 1) coordinates[3 * v] = 0;
  }
  const { places: nailPlaces, sides: nailSides, roots: nailRoots } =
    placeHumanNails(positions, normals, indices, coordinates, Uint8Array.of(0, 1));
  const vertices: Uint32Array = Uint32Array.from(
    [...nailPlaces.keys()].filter((v: number): boolean => coordinates[3 * v] === 1));
  const whole = { vertices, weights: new Float32Array(vertices.length) };
  const color = { rgb: [0.5, 0.5, 0.5] as AutoMovieVector3Tuple, clipped: 0 };
  const nails: IHumanNailTexels = prepareHumanNailTexels(
    { nail: whole, edge: whole, nailPlaces, nailSides, nailRoots }, indices, coordinates, { regions: { nail: color, edge: color } },
    positions.map((): number => 0.5),
  )!;
  // Half breadth of the nail in every half millimetre along it.
  const breadths: Map<number, number> = new Map();
  for (let t: number = 0; t < indices.length / 3; ++t) {
    if (nails.triangles[t] === 0) continue;
    for (let a: number = 0; a <= 20; ++a)
      for (let b: number = 0; a + b <= 20; ++b) {
        const weights: AutoMovieVector3Tuple = [a / 20, b / 20, (20 - a - b) / 20];
        const [y, z]: number[] = [1, 2].map((d: number): number =>
          weights.reduce((sum: number, w: number, k: number): number => sum + 1000 * w * positions[3 * indices[3 * t + k]! + d]!, 0));
        if (y! < 2 || y! > 6 || nails.weigh(t, weights) < 0.5) continue;
        const row: number = Math.floor(2 * y!);
        breadths.set(row, Math.max(breadths.get(row) ?? 0, Math.abs(z!)));
      }
  }
  const all: number[] = [...breadths.values()];
  assert.ok(all.length >= 8 && Math.max(...all) - Math.min(...all) < 0.3, all.join());
  assert.ok(Math.min(...all) > 3 && Math.max(...all) < 4.2, all.join());
});

test("a nail without a border or without normals ends straight at its tip", (): void => {
  const { positions, normals, coordinates, indices } = fixture();
  const plate: Uint8Array = Uint8Array.of(0, 1);
  const straight = (v: number): number => coordinates[3 * v] === 1 ? coordinates[3 * v + 1]! / 10 : 0;
  placeHumanNails(positions, normals, [], coordinates, plate).places.forEach((place: number, v: number): void =>
    assert.ok(Math.abs(place - straight(v)) < 1e-6));
  let reads = 0;
  const counted = positions.slice();
  for (let i = 0; i < counted.length; ++i)
    Object.defineProperty(counted, i, { get() { ++reads; return positions[i]!; } });
  const flat = placeHumanNails(counted, null, indices, coordinates, plate);
  assert.equal(reads, 0);
  flat.places.forEach((place, v) => assert.ok(Math.abs(place - straight(v)) < 1e-6));
  assert.ok(flat.sides.every((side: number): boolean => side === 0));
  assert.ok(flat.places.every((place: number, v: number): boolean => coordinates[3 * v] === 1 || place === 0));
});

test("a nail whose border steps with its triangles reaches its free border everywhere", (): void => {
  const { positions, normals, indices, coordinates } = fixture();
  // Every second column of the last row stays a millimetre behind the arc.
  for (let v: number = 0; v < positions.length / 3; ++v) {
    const z: number = Math.round(1000 * positions[3 * v + 2]!);
    if (coordinates[3 * v] === 1 && z % 2 === 0 && Math.abs(1000 * positions[3 * v + 1]! - border(z)) < 1e-6) {
      positions[3 * v + 1] = (border(z) - 1) / 1000;
      coordinates[3 * v + 1] = border(z) - 1;
    }
  }
  const { places } = placeHumanNails(positions, normals, indices, coordinates, Uint8Array.of(0, 1));
  for (let z: number = -3; z <= 3; ++z) {
    const last: number = Math.max(...[...places.keys()].filter((v: number): boolean =>
      coordinates[3 * v] === 1 && Math.round(1000 * positions[3 * v + 2]!) === z).map((v: number): number => places[v]!));
    assert.ok(last > 1 - 1e-6 && last < 1.15, `${z}: ${last}`);
  }
});

test("an image draws both borders of a nail's free edge", (): void => {
  const { positions, normals, indices, coordinates } = fixture();
  const { places: nailPlaces, sides: nailSides, roots: nailRoots } =
    placeHumanNails(positions, normals, indices, coordinates, Uint8Array.of(0, 1));
  const on = (v: number): boolean => coordinates[3 * v] === 1;
  const vertices: Uint32Array = Uint32Array.from([...nailPlaces.keys()].filter(on));
  const whole = { vertices, weights: new Float32Array(vertices.length) };
  const color = (rgb: AutoMovieVector3Tuple) => ({ rgb, clipped: 0 });
  const bed: AutoMovieVector3Tuple = [0.6, 0.3, 0.2];
  const edge: AutoMovieVector3Tuple = [0.8, 0.6, 0.5];
  const skin: AutoMovieVector3Tuple = [0.5, 0.25, 0.15];
  const factors: number[] = [...nailPlaces.keys()].flatMap((v: number): AutoMovieVector3Tuple => on(v) ? edge : skin);
  const nails: IHumanNailTexels = prepareHumanNailTexels(
    { nail: whole, edge: whole, nailPlaces, nailSides, nailRoots }, indices, coordinates, { regions: { nail: color(bed), edge: color(edge) } }, factors,
  )!;
  const out: AutoMovieVector3Tuple = [0, 0, 0];
  const near = (drawn: readonly number[], wanted: readonly number[], where: string): void =>
    drawn.forEach((value: number, c: number): void => assert.ok(Math.abs(value - wanted[c]!) < 1e-6, `${where}: ${drawn.join()}`));
  // Every texel of a triangle that spans about ten of them.
  const places: AutoMovieVector3Tuple[] = [];
  for (let a: number = 0; a < 10; ++a)
    for (let b: number = 0; a + b < 10; ++b) places.push([(a + 1 / 3) / 10, (b + 1 / 3) / 10, (28 / 3 - a - b) / 10]);
  const seen: Record<"bed" | "edge" | "moon" | "skin", number> = { bed: 0, edge: 0, moon: 0, skin: 0 };
  for (let t: number = 0; t < indices.length / 3; ++t) {
    const corners: number[] = indices.slice(3 * t, 3 * t + 3);
    const count: number = corners.filter(on).length;
    assert.equal(nails.triangles[t], Number(count > 0));
    if (count === 0) continue;
    for (const weights of places) {
      const mix = (read: (v: number) => number): number =>
        corners.reduce((sum: number, v: number, k: number): number => sum + weights[k]! * read(v), 0);
      nails.read(t, weights, out);
      assert.ok(out.every((value: number): boolean => value > 0 && value <= 1));
      const drawn: number[] = out.map((value: number, c: number): number => value * mix((v: number): number => factors[3 * v + c]!));
      const [y, z]: number[] = [1, 2].map((d: number): number => 1000 * mix((v: number): number => positions[3 * v + d]!));
      const where: string = `${y} ${z}`;
      // The colour of the nail ends on its outline, however far its vertices would carry it.
      if (Math.abs(z!) - 4 > 0.35 || y! - border(z!) > 0.45) {
        near(drawn, skin, where);
        assert.equal(nails.weigh(t, weights), 0);
        ++seen.skin;
      }
      if (count < 3) continue;
      // The edge is 0.8 mm wide in the middle and runs out at the sides. Its blend is 0.4 mm wide, and the
      // triangles' chords fall short of the arcs by less than 0.1 mm.
      const past: number = border(z!) - y! - (0.8 - 0.8 * ((z! / 4) * (z! / 4)));
      // The half moon at the root is paler than the bed, and no chord draws it 0.1 mm beside its place.
      const moon: number = weighHumanNailMoon(1 - (border(z!) - y! + 0.1) / 10, ((z! / 4) * (z! / 4)));
      if (past > 0.3 && moon > 0) {
        assert.ok(drawn[0]! > bed[0] - 1e-6 && drawn[0]! < edge[0], where);
        ++seen.moon;
      }
      if (past > 0.3 && moon === 0) {
        near(drawn, bed, where);
        assert.equal(nails.weigh(t, weights), 1);
        ++seen.bed;
      }
      if (past < -0.3 && border(z!) - y! > 0.3) {
        near(drawn, edge, where);
        ++seen.edge;
      }
    }
  }
  assert.ok(seen.bed > 1000 && seen.edge > 50 && seen.moon > 200 && seen.skin > 500, JSON.stringify(seen));
  // A gutter texel repeats the edge of its triangle.
  const inner: number = [...nails.triangles.keys()].find((t: number): boolean => indices.slice(3 * t, 3 * t + 3).every(on))!;
  const beside: AutoMovieVector3Tuple = [0, 0, 0];
  nails.read(inner, [1.2, -0.2, 0], beside);
  nails.read(inner, [1, 0, 0], out);
  near(beside, out, "gutter");
  const none = { vertices: new Uint32Array(0), weights: new Float32Array(0) };
  assert.equal(prepareHumanNailTexels({ nail: none, edge: none, nailPlaces, nailSides, nailRoots }, indices, coordinates, { regions: { nail: color(bed), edge: color(edge) } }, factors), null);
});
