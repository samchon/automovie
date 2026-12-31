import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { nclose, throwsError, ulps } from "@automovie/config";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalVertices,
  IAutoMovieMeshSelfContact,
} from "@automovie/interface";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { countLeastUnits } from "../test/engine/countLeastUnits";
import { prepareMeshSelfContact } from "./prepareMeshSelfContact";
import { trianglesPierce } from "./trianglesPierce";

/** A flat strip of `n` by `m` unit-square cells, two triangles each, in the XZ plane at y = 0, normals +Y. */
function strip(n: number, m: number, cell: number): IAutoMovieMesh {
  const positions: number[] = [];
  for (let i: number = 0; i <= n; ++i)
    for (let j: number = 0; j <= m; ++j) positions.push(i * cell, 0, j * cell);
  const indices: number[] = [];
  const at = (i: number, j: number): number => i * (m + 1) + j;
  for (let i: number = 0; i < n; ++i)
    for (let j: number = 0; j < m; ++j)
      indices.push(
        at(i, j),
        at(i, j + 1),
        at(i + 1, j),
        at(i + 1, j),
        at(i, j + 1),
        at(i + 1, j + 1),
      );
  return { positions, indices, normals: null, uvs: null, skin: null };
}

/**
 * Fold the strip about the line x = `hinge`, y = 0 by `degrees`: the part past
 * the hinge turns about the Z axis. With `sink`, the folded part farther than
 * 2 cm from the hinge also drops by `sink` per metre beyond it, so a fold that
 * ends above the first part bends down through it, as a collapsing skin does.
 */
function fold(
  positions: ArrayLike<number>,
  hinge: number,
  degrees: number,
  sink: number = 0,
): number[] {
  const angle: number = (degrees * Math.PI) / 180;
  const out: number[] = Array.from(positions);
  for (let v: number = 0; v < positions.length; v += 3) {
    const x: number = positions[v]! - hinge;
    if (x <= 0) continue;
    out[v] = hinge + x * Math.cos(angle);
    out[v + 1] = x * Math.sin(angle) - sink * Math.max(0, x - 0.02);
  }
  return out;
}

function area(positions: ArrayLike<number>, indices: ArrayLike<number>, triangle: number): number {
  const p = (k: number): number[] => {
    const v: number = 3 * indices[3 * triangle + k]!;
    return [positions[v]!, positions[v + 1]!, positions[v + 2]!];
  };
  const [a, b, c] = [p(0), p(1), p(2)];
  const u: number[] = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
  const w: number[] = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
  return (
    Math.hypot(
      u[1]! * w[2]! - u[2]! * w[1]!,
      u[2]! * w[0]! - u[0]! * w[2]!,
      u[0]! * w[1]! - u[1]! * w[0]!,
    ) / 2
  );
}

/** Two tori of `n` by `n` quads that pass through each other. */
function tori(n: number): Omit<IAutoMovieMesh, "positions" | "indices"> & { positions: number[]; indices: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let copy: number = 0; copy < 2; ++copy) {
    const base: number = positions.length / 3;
    const shiftX: number = copy === 0 ? 0 : 0.65;
    const shiftY: number = copy === 0 ? 0 : 0.04;
    for (let i: number = 0; i < n; ++i) {
      const u: number = (2 * Math.PI * i) / n;
      const cu: number = Math.cos(u);
      const su: number = Math.sin(u);
      for (let j: number = 0; j < n; ++j) {
        const v: number = (2 * Math.PI * j) / n;
        const rad: number = 1 + 0.35 * Math.cos(v);
        positions.push(rad * cu + shiftX, 0.35 * Math.sin(v) + shiftY, rad * su);
      }
    }
    for (let i: number = 0; i < n; ++i) {
      const ni: number = (i + 1) % n;
      for (let j: number = 0; j < n; ++j) {
        const nj: number = (j + 1) % n;
        const a: number = base + i * n + j;
        const b: number = base + ni * n + j;
        const c: number = base + ni * n + nj;
        const d: number = base + i * n + nj;
        indices.push(a, c, b, a, d, c);
      }
    }
  }
  return { positions, indices, normals: null, uvs: null, skin: null };
}

/** The exact product of the winding normals of two triangles, up to a positive factor. */
function facingProduct(positions: readonly number[]): bigint {
  const p: bigint[] = positions.map(countLeastUnits);
  const normal = (at: number): bigint[] => {
    const u: bigint[] = [0, 1, 2].map((k) => p[at + 3 + k]! - p[at + k]!);
    const v: bigint[] = [0, 1, 2].map((k) => p[at + 6 + k]! - p[at + k]!);
    return [0, 1, 2].map((k) => {
      const i: number = (k + 1) % 3;
      const j: number = (k + 2) % 3;
      return u[i]! * v[j]! - u[j]! * v[i]!;
    });
  };
  const [a, b] = [normal(0), normal(9)];
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

describe("prepareMeshSelfContact", () => {
  it("exposes the rest welds once without giving the observer control of adjacency", (): void => {
    const mesh: IAutoMovieMesh = {
      ...strip(1, 1, 1),
      positions: [0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 0, 1, 1, -1, 1, 1, 1],
      indices: [0, 1, 2, 3, 4, 5],
    };
    let reads: number = 0;
    const measure: ReturnType<typeof prepareMeshSelfContact> = prepareMeshSelfContact(
      mesh,
      (vertices: readonly number[]): void => {
        ++reads;
        assert.deepEqual(vertices, [0, 1, 2, 0, 3, 4]);
        (vertices as number[])[3] = 5;
      },
    );
    const posed: number[] = Array.from(mesh.positions);
    posed[9] = 0.5;
    posed[10] = 0.5;
    posed[11] = -1;
    posed[12] = 0.75;
    assert.equal(prepareMeshSelfContact({ ...mesh, positions: posed })(posed).crossings.length, 1);
    assert.deepEqual(measure(posed).crossings, []);
    assert.deepEqual(measure(mesh.positions).crossings, []);
    assert.equal(reads, 1);
  });

  it("streams facing pairs once without retaining them", (): void => {
    const positions: number[] = [];
    for (let i: number = 0; i < 32; ++i) {
      const z: number = i * 0.00001;
      positions.push(0, 0, z, i % 2, (i + 1) % 2, z, (i + 1) % 2, i % 2, z);
    }
    const measure: ReturnType<typeof prepareMeshSelfContact> =
      prepareMeshSelfContact({ positions, indices: null, normals: null, uvs: null, skin: null });
    const seen: Set<number> = new Set();
    const streamed: IAutoMovieMeshSelfContact = measure(positions, {
      margin: 0.001,
      onFacing: (a: number, b: number, distance: number): void => {
        assert.ok(a < b && (b - a) % 2 === 1);
        assert.ok(Math.abs(distance - (b - a) * 0.00001) < 1e-15);
        const pair: number = 32 * a + b;
        assert.ok(!seen.has(pair));
        seen.add(pair);
      },
    });
    assert.equal(seen.size, 256);
    assert.deepEqual(streamed, { crossings: [], facing: [] });
    assert.equal(measure(positions, { margin: 0.001 }).facing.length, 256);
  });

  it("bounds coordinate reads for equally oriented layers inside the margin", (): void => {
    const layers: number = 32;
    const positions: number[] = [];
    for (let i: number = 0; i < layers; ++i) {
      const z: number = i * 0.00001;
      positions.push(0, 0, z, 1, 0, z, 0, 1, z);
    }
    const measure: ReturnType<typeof prepareMeshSelfContact> =
      prepareMeshSelfContact({ positions, indices: null, normals: null, uvs: null, skin: null });
    for (const direction of [1, -1]) {
      let reads: number = 0;
      const posed: number[] = new Array<number>(positions.length);
      positions.forEach((value: number, index: number): void => {
        Object.defineProperty(posed, index, {
          get(): number {
            ++reads;
            return index % 3 === 2 ? direction * value : value;
          },
        });
      });
      assert.deepEqual(measure(posed, { margin: 0.001 }), {
        crossings: [],
        facing: [],
      });
      assert.ok(reads <= 2 * positions.length, `${reads} coordinate reads`);
    }
  });

  it("keeps coplanar overlap inside the facing search margin", (): void => {
    function layers(z: number): number[] {
      return [
        0, 0, 0, 1, 0, 0, 0, 1, 0,
        0.1, 0.1, z, 0.3, 0.1, z, 0.1, 0.3, z,
      ];
    }
    const measure: ReturnType<typeof prepareMeshSelfContact> =
      prepareMeshSelfContact({
        positions: layers(1),
        indices: null,
        normals: null,
        uvs: null,
        skin: null,
      });
    // One unit in the last place at 1 m is rounding, a picometre is a gap. At
    // any size the answer is that of the same figure at 1 m.
    for (const size of [2 ** -20, 1, 2 ** 20])
      for (const margin of [0, 0.001 * size]) {
        const at = (z: number): number[] => layers(z).map((value) => value * size);
        assert.deepEqual(measure(at(Number.EPSILON), { margin }).crossings, [
          { triangle: 0, other: 1, coplanar: true },
        ]);
        assert.deepEqual(measure(at(1e-12), { margin }).crossings, []);
      }
  });

  it("finds a known crossing pair, whose triangles hold the known area", () => {
    // A unit right triangle pierced through its interior by a vertical blade.
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0.2, 0.2, -1, 0.2, 0.2, 1, 0.3, 0.2, 1],
      indices: [0, 1, 2, 3, 4, 5],
      normals: null,
      uvs: null,
      skin: null,
    };
    const contact: IAutoMovieMeshSelfContact = prepareMeshSelfContact(mesh)(mesh.positions);
    assert.deepStrictEqual(contact.crossings, [{ triangle: 0, other: 1, coplanar: false }]);
    const crossed: number = contact.crossings.reduce(
      (sum, c) => sum + area(mesh.positions, mesh.indices!, c.triangle) + area(mesh.positions, mesh.indices!, c.other),
      0,
    );
    // Half of the unit square plus half of a 0.1 by 2 blade.
    assert.ok(nclose(crossed, 0.5 + 0.1, ulps(1, 32)));
  });

  it("skips pairs sharing a vertex, a physical vertex or a welded position, and keeps distinct sources", () => {
    // The blade shares the first triangle's corner at the origin through a duplicate vertex 3.
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0.2, 0.2, -1, 0.2, 0.2, 1];
    const shared: IAutoMovieMesh = {
      positions,
      indices: [0, 1, 2, 0, 4, 5],
      normals: null,
      uvs: null,
      skin: null,
    };
    const duplicate: IAutoMovieMesh = { ...shared, indices: [0, 1, 2, 3, 4, 5] };
    const declare = (same: boolean): IAutoMovieMeshPhysicalVertices => ({
      sources: [
        { domain: "test", id: 0 },
        { domain: "test", id: same ? 0 : 1 },
      ],
      vertices: [0, null, null, 1, null, null],
    });
    for (const [label, mesh] of [
      ["shared index", shared],
      ["welded position", duplicate],
      ["one physical source", { ...duplicate, physicalVertices: declare(true) }],
    ] as const)
      assert.deepStrictEqual(prepareMeshSelfContact(mesh)(positions).crossings, [], label);
    assert.deepStrictEqual(
      prepareMeshSelfContact({ ...duplicate, physicalVertices: declare(false) })(positions).crossings,
      [{ triangle: 0, other: 1, coplanar: false }],
      "distinct physical sources",
    );
  });

  it("reports a face that is listed twice, whichever way round", () => {
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    for (const again of [[0, 1, 2], [2, 1, 0]])
      assert.deepStrictEqual(
        prepareMeshSelfContact({
          positions, indices: [0, 1, 2, ...again], normals: null, uvs: null, skin: null,
        })(positions).crossings,
        [{ triangle: 0, other: 1, coplanar: true }],
      );
  });

  it("reports nothing on a contact-free surface", () => {
    const mesh: IAutoMovieMesh = strip(12, 4, 0.01);
    const measure = prepareMeshSelfContact(mesh);
    for (const degrees of [0, 45, 90, 150]) {
      const contact: IAutoMovieMeshSelfContact = measure(fold(mesh.positions, 0.06, degrees), {
        margin: 0.001,
      });
      assert.deepStrictEqual(contact, { crossings: [], facing: [] }, `${degrees} degrees`);
    }
  });

  it("finds a strip folded through itself, refitted as when built on the posed surface", () => {
    const mesh: IAutoMovieMesh = strip(12, 4, 0.01);
    // 170 degrees leaves the fold 0.17 m per metre above the first part; the
    // sink of 0.5 brings it through y = 0 about 3 cm from the hinge.
    const posed: number[] = fold(mesh.positions, 0.06, 170, 0.5);
    const refitted: IAutoMovieMeshSelfContact = prepareMeshSelfContact(mesh)(posed, { margin: 0.002 });
    const rebuilt: IAutoMovieMeshSelfContact = prepareMeshSelfContact({ ...mesh, positions: posed })(posed, {
      margin: 0.002,
    });
    assert.ok(refitted.crossings.length > 0);
    assert.deepStrictEqual(refitted.crossings, rebuilt.crossings);
    assert.deepStrictEqual(
      refitted.facing.map((f) => [f.triangle, f.other]),
      rebuilt.facing.map((f) => [f.triangle, f.other]),
    );
    refitted.facing.forEach((f, k) => assert.ok(nclose(f.distance, rebuilt.facing[k]!.distance, ulps(0.1, 64))));
    // Every crossing pair joins a cell before the hinge with one past it.
    const hingeCells: number = 6 * 4 * 2;
    for (const c of refitted.crossings) assert.ok(c.triangle < hingeCells && c.other >= hingeCells);
  });

  it("reports facing sheets within the reach with their gap, and sheets facing alike never", () => {
    const sheet: IAutoMovieMesh = strip(3, 3, 0.01);
    const count: number = sheet.positions.length / 3;
    // A second sheet 0.5 mm above, wound the other way so its normal points down at the first.
    const facingDown: IAutoMovieMesh = {
      positions: [
        ...sheet.positions,
        ...Array.from(sheet.positions).map((value, k) => (k % 3 === 1 ? 0.0005 : value)),
      ],
      indices: [
        ...sheet.indices!,
        ...Array.from(sheet.indices!).map((_, k, all) => count + all[k - (k % 3) + [0, 2, 1][k % 3]!]!),
      ],
      normals: null,
      uvs: null,
      skin: null,
    };
    const facing = prepareMeshSelfContact(facingDown)(facingDown.positions, { margin: 0.001 }).facing;
    assert.ok(facing.length > 0);
    for (const f of facing) assert.ok(nclose(f.distance, 0.0005, ulps(0.03, 64)));
    assert.deepStrictEqual(
      prepareMeshSelfContact(facingDown)(facingDown.positions, { margin: 0.0004 }).facing,
      [],
      "beyond the reach",
    );
    const alike: IAutoMovieMesh = {
      ...facingDown,
      indices: [...sheet.indices!, ...Array.from(sheet.indices!).map((v) => count + v)],
    };
    assert.deepStrictEqual(
      prepareMeshSelfContact(alike)(alike.positions, { margin: 0.001 }).facing,
      [],
      "facing alike",
    );
  });

  it("refuses another vertex count, an interior tolerance outside [0, 0.5) and a negative margin", () => {
    const mesh: IAutoMovieMesh = strip(2, 2, 0.01);
    const measure = prepareMeshSelfContact(mesh);
    assert.ok(throwsError(() => measure(mesh.positions.slice(3)), "vertex count"));
    assert.ok(throwsError(() => measure(mesh.positions, { interiorTolerance: 0.5 }), "tolerance"));
    assert.ok(throwsError(() => measure(mesh.positions, { margin: -1e-3 }), "margin"));
  });

  it("finds exactly the crossings that a test of all pairs finds on two tori", () => {
    const mesh = tori(24);
    const { positions, indices } = mesh;
    const strict = prepareMeshSelfContact(mesh)(positions);
    // Every pair of the two copies, tested without the hierarchy.
    const boxes: number[][] = [];
    const corners: number[][][] = [];
    for (let t: number = 0; t < indices.length; t += 3) {
      const face: number[][] = [0, 1, 2].map((k) => {
        const v: number = 3 * indices[t + k]!;
        return Array.from(positions.slice(v, v + 3));
      });
      corners.push(face);
      boxes.push([0, 1, 2].flatMap((a) => {
        const values: number[] = face.map((p) => p[a]!);
        return [Math.min(...values), Math.max(...values)];
      }));
    }
    const half: number = corners.length / 2;
    const expected: string[] = [];
    for (let s: number = 0; s < half; ++s)
      for (let t: number = half; t < 2 * half; ++t) {
        const p: number[] = boxes[s]!;
        const q: number[] = boxes[t]!;
        if (p[0]! > q[1]! || q[0]! > p[1]! || p[2]! > q[3]! || q[2]! > p[3]! || p[4]! > q[5]! || q[4]! > p[5]!)
          continue;
        if (trianglesPierce(corners[s]!, corners[t]!, 0)) expected.push(`${s} ${t}`);
      }
    assert.ok(expected.length > 0);
    assert.deepStrictEqual(
      strict.crossings.map((c) => `${c.triangle} ${c.other}`),
      expected,
    );
  });

  it("ends at one crossing of the full census and at none where the census is empty", () => {
    const mesh = tori(24);
    const measure = prepareMeshSelfContact(mesh);
    for (const margin of [0, 0.015]) {
      const census = measure(mesh.positions, { margin });
      const first = measure(mesh.positions, { margin }, true);
      assert.ok(census.crossings.length > 1);
      assert.equal(first.crossings.length, 1);
      const key = ({ triangle, other, coplanar }: IAutoMovieMeshSelfContact["crossings"][number]): string =>
        `${triangle} ${other} ${coplanar}`;
      assert.ok(census.crossings.map(key).includes(key(first.crossings[0]!)));
      // Facing pairs met before the crossing are pairs of the census.
      const facing = new Set(census.facing.map((f) => `${f.triangle} ${f.other} ${f.distance}`));
      for (const f of first.facing) assert.ok(facing.has(`${f.triangle} ${f.other} ${f.distance}`));
    }
    const apart = Array.from(mesh.positions, (value, k) =>
      k >= mesh.positions.length / 2 && k % 3 === 1 ? value + 2 : value);
    assert.deepEqual(measure(apart, undefined, true), measure(apart));
    assert.deepEqual(measure(apart, undefined, true), { crossings: [], facing: [] });
  });

  it("keeps crossings and facing distances of a figure at both ends of the size range", () => {
    // A floor, a blade through it and a sheet a quarter above it that looks down.
    const figure: number[] = [
      0, 0, 0, 4, 0, 0, 0, 4, 0,
      0.5, 0.5, -1, 0.5, 0.5, 0.125, 1, 0.5, 0.125,
      1, 1, 0.25, 1, 2, 0.25, 2, 1, 0.25,
    ];
    for (const exponent of [-300, -181, 0, 181, 300]) {
      const size: number = powerOfTwo(exponent);
      const positions: number[] = figure.map((value) => value * size);
      const measure = prepareMeshSelfContact({
        positions, indices: null, normals: null, uvs: null, skin: null,
      });
      assert.deepEqual(measure(positions, { margin: 0.25 * size }), {
        crossings: [{ triangle: 0, other: 1, coplanar: false }],
        facing: [{ triangle: 0, other: 2, distance: 0.25 * size }],
      }, `2^${exponent}`);
      assert.deepEqual(measure(positions, { margin: 0.249 * size }).facing, [], `2^${exponent} beyond`);
    }
  });

  it("agrees with the exact sign on faces just past a right angle at any size", () => {
    // The second face stands on the first one's normal but for a tilt, so the
    // product of the two normals has the sign of the tilt alone.
    const tilt: number = powerOfTwo(-40);
    for (const exponent of [-300, 0, 300])
      for (const sign of [1, -1]) {
        const size: number = powerOfTwo(exponent);
        const positions: number[] = [
          0.1, 0.2, 0.3, 1.3, 0.7, 0.4, 0.4, 1.6, 0.9,
          0.3, 0.4, 1.1, 0, 0, 0, 0, 0, 0,
        ];
        const u: number[] = [1.2, 0.5, 0.1];
        const v: number[] = [0.3, 1.4, 0.6];
        const n: number[] = [0, 1, 2].map((k) => {
          const i: number = (k + 1) % 3;
          const j: number = (k + 2) % 3;
          return u[i]! * v[j]! - u[j]! * v[i]!;
        });
        // One edge along u, the other along the normal and slightly along v.
        for (let k: number = 0; k < 3; ++k) {
          positions[12 + k] = positions[9 + k]! + u[k]!;
          positions[15 + k] = positions[9 + k]! + n[k]! + sign * tilt * v[k]!;
        }
        const placed: number[] = positions.map((value) => value * size);
        // u x (n + tilt v) = u x n + tilt n, whose product with n is the tilt.
        const exact: bigint = facingProduct(placed);
        assert.equal(exact < 0n, sign < 0);
        const { facing, crossings } = prepareMeshSelfContact({
          positions: placed, indices: null, normals: null, uvs: null, skin: null,
        })(placed, { margin: 4 * size });
        assert.deepEqual(crossings, []);
        assert.equal(facing.length, sign < 0 ? 1 : 0, `2^${exponent} ${sign}`);
      }
  });

  it("answers local edits, their undo and a pose edited in place as a new reader does", () => {
    const mesh = tori(16);
    const { positions } = mesh;
    const options = { margin: 0.05 };
    const measure = prepareMeshSelfContact(mesh);
    const check = (pose: number[], label: string): void =>
      assert.deepStrictEqual(measure(pose, options), prepareMeshSelfContact(mesh)(pose, options), label);
    // Twenty vertices of the second torus rise, or only the sign of a zero changes.
    const raised: number[] = positions.map((value, k) =>
      k >= positions.length - 60 && k % 3 === 1 ? value + 0.3 : value);
    const signed: number[] = positions.map((value) => (Object.is(value, 0) ? -0 : value));
    const apart: number[] = positions.map((value, k) =>
      k >= positions.length / 2 && k % 3 === 1 ? value + 2 : value);
    assert.notDeepStrictEqual(measure(raised, options), measure(positions, options));
    for (const [label, pose] of Object.entries({
      positions, raised, again: raised, undone: positions, signed, apart, back: raised,
    }))
      check(pose, label);
    const edited: number[] = positions.slice();
    check(edited, "before the edit in place");
    edited[1] = edited[1]! + 0.4;
    check(edited, "after the edit in place");
  });

  it("keeps the first list for the next measurement only when asked to retain it", () => {
    const mesh = tori(16);
    const expected = prepareMeshSelfContact(mesh)(mesh.positions);
    assert.ok(expected.crossings.length > 0);
    const raised: number[] = mesh.positions.map((value, k) =>
      k >= mesh.positions.length - 60 && k % 3 === 1 ? value + 0.3 : value);
    for (const retain of [true, false]) {
      const measure = prepareMeshSelfContact(mesh);
      assert.deepStrictEqual(measure(mesh.positions, { retain }), expected);
      const sort = Array.prototype.sort;
      let sorts: number = 0;
      let again: IAutoMovieMeshSelfContact;
      try {
        Array.prototype.sort = function (this: unknown[], compare?: (a: unknown, b: unknown) => number) {
          ++sorts;
          return sort.call(this, compare);
        } as typeof sort;
        again = measure(mesh.positions, { retain });
      } finally {
        Array.prototype.sort = sort;
      }
      // A list kept for an unchanged pose is copied without ordering a new one.
      assert.equal(sorts === 0, retain, `${sorts} sorts`);
      assert.deepStrictEqual(again, expected);
      assert.deepStrictEqual(measure(raised, { retain }), prepareMeshSelfContact(mesh)(raised));
    }
  });

  it("recovers from a pose that fails while it is read", () => {
    const mesh = tori(12);
    const options = { margin: 0.05 };
    const moved: number[] = mesh.positions.map((value, k) => (k % 3 === 1 ? 2 * value : value));
    for (const before of [0, 1, 2, 3]) {
      const measure = prepareMeshSelfContact(mesh);
      for (let i: number = 0; i < before; ++i) measure(mesh.positions, options);
      const broken: number[] = new Proxy(moved, {
        get(values: number[], key: string | symbol, receiver: unknown): unknown {
          if (key === String(moved.length / 2)) throw new Error("unreadable");
          return Reflect.get(values, key, receiver);
        },
      });
      assert.ok(throwsError(() => measure(broken, options), "unreadable"));
      for (const pose of [mesh.positions, moved, mesh.positions])
        assert.deepStrictEqual(
          measure(pose, options), prepareMeshSelfContact(mesh)(pose, options), `${before} poses before`);
    }
  });

  it("keeps the outer pose while a callback measures another one", () => {
    const mesh = tori(12);
    const other: number[] = mesh.positions.map((value, k) => (k % 3 === 1 ? 2 * value : value));
    const margin: number = 0.05;
    const expected = prepareMeshSelfContact(mesh)(mesh.positions, { margin });
    const inner = prepareMeshSelfContact(mesh)(other, { margin });
    assert.ok(expected.facing.length > 1);
    const measure = prepareMeshSelfContact(mesh);
    for (let round: number = 0; round < 4; ++round) {
      const facing: IAutoMovieMeshSelfContact["facing"][number][] = [];
      const { crossings } = measure(mesh.positions, {
        margin,
        onFacing: (triangle: number, second: number, distance: number): void => {
          if (facing.length === 0) assert.deepStrictEqual(measure(other, { margin }), inner);
          facing.push({ triangle, other: second, distance });
        },
      });
      facing.sort((a, b) => a.triangle - b.triangle || a.other - b.other);
      assert.deepStrictEqual({ crossings, facing }, expected, `round ${round}`);
    }
  });

  it("reads the faces alone where most vertices belong to none", () => {
    for (const unused of [100, 200]) {
      const positions: number[] = [
        0, 0, 0, 1, 0, 0, 0, 1, 0, 5, 0, 0, 6, 0, 0, 5, 1, 0,
        ...Array.from({ length: 3 * unused }, (_, k) => 10 + k),
      ];
      const measure = prepareMeshSelfContact({
        positions, indices: [0, 1, 2, 3, 4, 5], normals: null, uvs: null, skin: null,
      });
      for (let round: number = 0; round < 4; ++round) {
        let reads: number = 0;
        const pose: number[] = new Proxy(positions, {
          get(values: number[], key: string | symbol, receiver: unknown): unknown {
            if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
            return Reflect.get(values, key, receiver);
          },
        });
        assert.deepEqual(measure(pose), { crossings: [], facing: [] });
        assert.equal(reads, 18, `${unused} unused, round ${round}`);
      }
    }
  });

  it("keeps the crossings of 32k triangles when it also looks for facing pairs", () => {
    const dense = tori(90);
    const measure = prepareMeshSelfContact(dense);
    const strict = measure(dense.positions);
    const near = measure(dense.positions, { margin: 0.015 });
    assert.equal(strict.facing.length, 0);
    assert.ok(strict.crossings.length > 0);
    assert.deepStrictEqual(near.crossings, strict.crossings);
    assert.ok(near.facing.length > 0);
  });

  it("keeps rest welds through a pose and records that a changed rest needs a new preparation", (): void => {
    // Two triangles share a corner at rest through distinct copies (vertices 1 and 3).
    const rest: IAutoMovieMesh = {
      positions: [
        0, 0, 0, 1, 0, 0, 0, 1, 0,
        1, 0, 0, 0.4, 0.4, -1, 0.7, 0.4, 1,
      ],
      indices: [0, 1, 2, 3, 4, 5],
      normals: null, uvs: null, skin: null,
    };
    // The copy moves away so the blade crosses the first triangle's interior.
    const parted: number[] = [
      0, 0, 0, 1, 0, 0, 0, 1, 0,
      0.4, 0.4, 0.2, 0.4, 0.4, -1, 0.7, 0.4, 1,
    ];
    const measure = prepareMeshSelfContact(rest);
    // The rest weld keeps the pair neighbours although the pose parts the copies.
    assert.deepStrictEqual(measure(parted).crossings, []);
    // A fresh preparation at the changed rest sees distinct copies and reports the crossing.
    const changed = prepareMeshSelfContact({ ...rest, positions: parted });
    assert.deepStrictEqual(changed(parted).crossings, [{ triangle: 0, other: 1, coplanar: false }]);
    // Rejoining the copies keeps them neighbours again.
    assert.deepStrictEqual(measure(rest.positions).crossings, []);
  });

  it("revisits only changed faces for one deformed piece among 8 and 16", (): void => {
    for (const pieces of [8, 16]) {
      // Each piece is two unit triangles far apart, with one stationary crossing pair beyond them.
      const positions: number[] = [];
      const indices: number[] = [];
      for (let k: number = 0; k < pieces; ++k) {
        const x: number = 4 * k;
        const base: number = positions.length / 3;
        positions.push(x, 0, 0, x + 1, 0, 0, x, 1, 0, x + 1, 0, 0, x + 1, 1, 0, x, 1, 0);
        indices.push(base, base + 1, base + 2, base + 3, base + 4, base + 5);
      }
      const far: number = positions.length / 3;
      positions.push(100, 100, 0, 101, 100, 0, 100, 101, 0, 100.25, 100.25, -1, 100.25, 100.25, 1, 100.75, 100.25, 1);
      indices.push(far, far + 1, far + 2, far + 3, far + 4, far + 5);
      const mesh: IAutoMovieMesh = { positions, indices, normals: null, uvs: null, skin: null };
      const posed: number[] = positions.slice();
      const measure = prepareMeshSelfContact(mesh);
      const first = measure(posed, { retain: true });
      assert.equal(first.crossings.length, 1);
      // Move one vertex of the first piece; the stationary crossing keeps its answer.
      const moved: number[] = positions.slice();
      moved[2] = 0.25;
      let retainedReads: number = 0;
      const retainedPose: number[] = new Proxy(moved, {
        get(target, key, receiver): unknown {
          if (typeof key === "string" && /^\d+$/.test(key)) ++retainedReads;
          return Reflect.get(target, key, receiver);
        },
      });
      const second = measure(retainedPose, { retain: true });
      assert.equal(second.crossings.length, 1);
      // A fresh preparation and measurement at the moved pose reads the whole mesh again.
      let freshReads: number = 0;
      const watched = (values: number[]): number[] => new Proxy(values, {
        get(target, key, receiver): unknown {
          if (typeof key === "string" && /^\d+$/.test(key)) ++freshReads;
          return Reflect.get(target, key, receiver);
        },
      });
      const rebuilt = prepareMeshSelfContact({ ...mesh, positions: watched(moved), indices: watched(indices) });
      const fromFresh = rebuilt(watched(moved), { retain: true });
      assert.deepStrictEqual(second, fromFresh);
      // The retained follow-up scans the pose once and refits only the changed leaf and its ancestors.
      assert.ok(retainedReads <= moved.length, `retained ${retainedReads} reads for ${moved.length} coordinates`);
      assert.ok(freshReads > retainedReads, `fresh ${freshReads} vs retained ${retainedReads}`);
      // With nothing moved the retained answer is copied without a new walk.
      const unchanged = measure(moved, { retain: true });
      assert.deepStrictEqual(unchanged, second);
    }
  });
});
