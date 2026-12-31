import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IHumanSurface } from "./IHumanSurface";
import { keepOuterSkin } from "./keepOuterSkin";

/** Tetrahedra of given size and place. A negative size turns the faces inward. */
function tetrahedra(...pieces: [size: number, at: number][]): IHumanSurface {
  const positions: number[] = [];
  const indices: number[] = [];
  pieces.forEach(([size, at], i) => {
    const s: number = Math.abs(size);
    positions.push(at, 0, 0, at + s, 0, 0, at, s, 0, at, 0, s);
    const faces: number[] = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3];
    indices.push(...(size > 0 ? faces : faces.reverse()).map((v) => 4 * i + v));
  });
  const count: number = 4 * pieces.length;
  return {
    positions: Float64Array.from(positions), normals: Float64Array.from(positions, (_, i) => i),
    indices: Uint32Array.from(indices), owners: Int32Array.from({ length: count }, (_, v) => v),
    charts: Float64Array.from({ length: 2 * count }, (_, i) => i), parts: Array.from({ length: count }, (_, v) => `${v}`), notes: [],
  };
}

describe("keepOuterSkin", () => {
  it.each([2, 4])("Resolve outer skin ownership once per source triangle across %i sheets", (count) => {
    const mesh = tetrahedra(...Array.from({ length: count }, (_, i): [number, number] => [i + 1, 10 * i]));
    const order = Uint32Array.from(mesh.indices, (_, i) =>
      mesh.indices[12 * (Math.floor(i / 3) % count) + 3 * Math.floor(i / (3 * count)) + i % 3]!);
    for (const reversed of [false, true]) {
      const source = reversed ? order.map((_, i) => order[order.length - 3 - i + 2 * (i % 3)]!) : order;
      let decisions = 0;
      const indices = new Proxy(source, {
        get(list, key) {
          if (key === "filter") return (keep: (v: number, i: number) => boolean) =>
            list.filter((v, i) => {
              ++decisions;
              return keep(v, i);
            });
          return Reflect.get(list, key, list);
        },
      });
      const result = keepOuterSkin({ ...mesh, indices });
      const start = 4 * (count - 1);
      assert.deepEqual(result.indices, source.filter((v) => v >= start).map((v) => v - start));
      assert.deepEqual(result.owners, mesh.owners.slice(start));
      assert.equal(result.notes.length, count - 1);
      assert.ok(decisions <= source.length / 3);
    }
  });

  it("separates two closed fans that meet only at one corner", () => {
    const surface = tetrahedra([2, 0], [1, 0]);
    // Rotate the smaller tetrahedron half a turn and move it to the
    // negative octant, reversing the winding after the reflection.
    for (let i = 12; i < surface.positions.length; ++i)
      surface.positions[i] = -surface.positions[i]!;
    const indices = surface.indices.map((v) => v === 4 ? 0 : v);
    indices.subarray(12).reverse();
    for (const order of [indices, Uint32Array.of(...indices.slice(12), ...indices.slice(0, 12))]) {
      const kept = keepOuterSkin({ ...surface, indices: order });
      assert.deepEqual(kept.indices, indices.slice(0, 12));
      assert.deepEqual(kept.positions, surface.positions.slice(0, 12));
      assert.deepEqual(kept.owners, Int32Array.of(0, 1, 2, 3));
      assert.equal(kept.notes.length, 1);
      assert.ok(kept.notes[0]!.detail.includes("loose piece of 4 triangles"));
      const directed = new Set<string>();
      for (let t = 0; t < kept.indices.length; t += 3)
        for (let i = 0; i < 3; ++i)
          directed.add(`${kept.indices[t + i]},${kept.indices[t + (i + 1) % 3]}`);
      assert.equal(directed.size, 12);
      for (const side of directed) assert.ok(directed.has(side.split(",").reverse().join(",")));
    }
  });

  it("keeps the winding and names an inward sheet even far from the origin", () => {
    const surface = tetrahedra([-1, 1000000]);
    const kept = keepOuterSkin(surface);
    assert.equal(kept.indices, surface.indices);
    assert.equal(kept.positions, surface.positions);
    assert.deepEqual(kept.notes.map(({ contract }) => contract), ["the outer skin encloses positive volume"]);
    const empty = tetrahedra();
    assert.equal(keepOuterSkin(empty), empty);
  });

  it("drops crumbs and cavities and keeps every value of the body", () => {
    const surface: IHumanSurface = tetrahedra([0.1, 5], [2, 0], [-1, 0.1]);
    const kept: IHumanSurface = keepOuterSkin(surface);
    assert.deepEqual([...kept.positions], [...surface.positions.slice(12, 24)]);
    assert.deepEqual([...kept.normals], [...surface.normals.slice(12, 24)]);
    assert.deepEqual([...kept.charts], [...surface.charts.slice(8, 16)]);
    assert.deepEqual([...kept.owners], [4, 5, 6, 7]);
    assert.deepEqual([...kept.indices], [...surface.indices.slice(12, 24)].map((v) => v - 4));
    assert.equal(kept.parts, surface.parts);
    // The volume of a corner of 0.1 m is a sixth of a thousandth of a cubic metre.
    assert.deepEqual(kept.notes.map(({ detail }) => detail.split(" is left out")[0]), [
      "A loose piece of 4 triangles and 166666.667 cubic millimetres", "A cavity of 4 triangles and 166666666.667 cubic millimetres",
    ]);
  });

  it.each([32, 64])("reads each of %i edges around a closed belt without a second bucket traversal", (count) => {
    // Two cones sharing a base, with the tip numbers on opposite sides of the belt numbers.
    const positions: number[] = [0, 0, 1];
    const corners: number[] = [];
    for (let i = 0; i < count; ++i) {
      const angle = 2 * Math.PI * i / count;
      positions.push(AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle), 0);
      const next = (i + 1) % count + 1;
      corners.push(0, i + 1, next, count + 1, next, i + 1);
    }
    positions.push(0, 0, -1);
    let reads = 0, coordinates = 0;
    const points = new Proxy(Float64Array.from(positions), {
      get(list, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++coordinates;
        return Reflect.get(list, key, list);
      },
    });
    const indices = new Proxy(Uint32Array.from(corners), {
      get(list, key) {
        if (key === Symbol.iterator) return function* () {
          for (const v of list) {
            ++reads;
            yield v;
          }
        };
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(list, key, list);
      },
    });
    const surface: IHumanSurface = {
      positions: points, normals: Float64Array.from(positions),
      indices, owners: new Int32Array(count + 2), parts: ["belt"],
      charts: new Float64Array(2 * (count + 2)), notes: [],
    };
    assert.equal(keepOuterSkin(surface), surface);
    // One index per corner for each of bucketing, matching and volume.
    // Each volume reads three points and the sheet shares one origin.
    assert.ok(reads <= 3 * corners.length + 1, `${reads} index and ${coordinates} coordinate reads`);
    assert.ok(coordinates <= 3 * corners.length + 3);
  });

  it("uses the right origin when consecutive faces alternate between distant sheets", () => {
    const mesh = tetrahedra([2, -1000000], [-1, 1000000]);
    const indices = new Uint32Array(mesh.indices.length);
    for (let i = 0; i < 12; i += 3) {
      indices.set(mesh.indices.subarray(i, i + 3), 2 * i);
      indices.set(mesh.indices.subarray(12 + i, 15 + i), 2 * i + 3);
    }
    const result = keepOuterSkin({ ...mesh, indices });
    assert.deepEqual(result.indices, mesh.indices.slice(0, 12));
    assert.deepEqual(result.notes, keepOuterSkin(mesh).notes);
  });

  it("compacts unused vertices even when every face belongs to the same sheet", () => {
    const surface = tetrahedra([1, 0], [2, 2]);
    const kept = keepOuterSkin({ ...surface, indices: surface.indices.slice(12) });
    assert.deepEqual(kept.owners, Int32Array.of(4, 5, 6, 7));
    assert.deepEqual(kept.indices, surface.indices.slice(0, 12));
    assert.equal(kept.notes.length, 0);
  });

  it("returns a surface of one piece as it is", () => {
    const surface: IHumanSurface = tetrahedra([2, 0]);
    assert.equal(keepOuterSkin(surface), surface);
  });
});
