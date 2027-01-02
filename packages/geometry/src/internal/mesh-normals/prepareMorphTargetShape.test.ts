import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareMorphTargetShape } from "../../operations/AutoMovieGeometryMeshInspectionOperations";
import type { IMorphTargetPose } from "./IMorphTargetPose";
import type { IMorphTargetShape } from "./IMorphTargetShape";

interface IMesh {
  positions: number[];
  normals: number[];
  indices: number[];
}

/** An open sheet in the XZ plane, facing +Y. */
function sheet(size: number): IMesh {
  const mesh: IMesh = { positions: [], normals: [], indices: [] };
  for (let r: number = 0; r < size; ++r)
    for (let c: number = 0; c < size; ++c) {
      mesh.positions.push(c, 0, r);
      mesh.normals.push(0, 1, 0);
      if (r + 1 === size || c + 1 === size) continue;
      const a: number = r * size + c;
      mesh.indices.push(a, a + size, a + size + 1, a, a + size + 1, a + 1);
    }
  return mesh;
}

/** A sphere or an open tube of radius one about Y, without rest normals. */
function round(radius: (y: number) => number): IMesh {
  const [rows, columns]: [number, number] = [8, 12];
  const mesh: IMesh = { positions: [], normals: [], indices: [] };
  for (let r: number = 0; r <= rows; ++r)
    for (let c: number = 0; c < columns; ++c) {
      const y: number = Math.sin((r / rows - 0.5) * 0.9 * Math.PI);
      const angle: number = (2 * Math.PI * c) / columns;
      mesh.positions.push(
        radius(y) * Math.cos(angle),
        y,
        radius(y) * Math.sin(angle),
      );
      mesh.normals.push(0, 0, 0);
      if (r === rows) continue;
      const a: number = r * columns + c;
      const b: number = r * columns + ((c + 1) % columns);
      mesh.indices.push(a, a + columns, b, b, a + columns, b + columns);
    }
  return mesh;
}

/** A quarter turn about +X that carries the shifted surface. */
function quarter(mesh: IMesh, shift: Float64Array): IMorphTargetPose {
  const at = (k: number): number => mesh.positions[k]! + shift[k]!;
  return {
    at: (v: number, out: number[]): void => {
      out.splice(0, 3, at(3 * v), -at(3 * v + 2), at(3 * v + 1));
    },
    back: (_v: number, n: readonly number[], out: number[]): void => {
      out.splice(0, 3, n[0]!, n[2]!, -n[1]!);
    },
  };
}

function same(
  actual: IMorphTargetShape,
  expected: IMorphTargetShape,
): void {
  assert.deepEqual(actual.indices, expected.indices);
  assert.deepEqual(actual.positions, expected.positions);
  assert.equal(actual.normals.length, expected.normals.length);
  actual.normals.forEach((value: number, i: number): void =>
    assert.ok(nclose(value, expected.normals[i]!, 1e-12), `normal ${i}`),
  );
}

describe("prepareMorphTargetShape", (): void => {
  for (const rows of [16, 32])
    test(`reads packed shifts once per needed vertex on a sheet with ${rows} rows`, () => {
      const mesh = sheet(rows);
      const moved = [rows + 1, 0, rows + 1];
      // Independent two-ring oracle. The normal rows touch a moved triangle.
      // Only their incident triangles need a shifted point for the unposed cross products.
      const ring = (inside: ReadonlySet<number>): Set<number> => {
        const result = new Set<number>();
        for (let i = 0; i < mesh.indices.length; i += 3) {
          const tri = mesh.indices.slice(i, i + 3);
          if (tri.some((v) => inside.has(v))) for (const v of tri) result.add(v);
        }
        return result;
      };
      const output = ring(new Set(moved));
      const support = ring(output);
      const reads = new Map<number, number>();
      const slot = (v: number): number | undefined => {
        reads.set(v, 1 + (reads.get(v) ?? 0));
        return v === 0 ? 1 : v === rows + 1 ? 0 : undefined;
      };
      const target = prepareMorphTargetShape(mesh);
      assert.deepEqual(target(new Float64Array(), [], undefined, slot),
        { positions: [], indices: [], normals: [] });
      assert.equal(reads.size, 0);
      for (const rise of [0.25, -0.5, 0.25]) {
        const dense = new Float64Array(mesh.positions.length);
        dense[3 * (rows + 1) + 1] = rise;
        dense[1] = -rise;
        const packed = Float64Array.of(0, rise, 0, 0, -rise, 0);
        for (const pose of [undefined, quarter(mesh, dense)]) {
          reads.clear();
          const actual = target(packed, moved, pose, slot);
          assert.deepEqual(actual, prepareMorphTargetShape(mesh)(dense, moved, pose));
          assert.deepEqual(new Set(actual.indices), output);
          assert.deepEqual(new Set(reads.keys()), pose ? output : support);
          for (const count of reads.values()) assert.equal(count, 1);
        }
      }
      const zero = new Float64Array(mesh.positions.length);
      assert.deepEqual(target(new Float64Array(), moved, undefined, () => undefined),
        target(zero, moved));
      assert.throws(() => target(zero, moved, undefined, () => { throw new Error("absent"); }), /absent/);
      assert.deepEqual(target(zero, moved), prepareMorphTargetShape(mesh)(zero, moved));
    });

  test("packed targets alternate dense words, distant islands and omitted slots", () => {
    for (const size of [32, 64]) {
      const mesh = sheet(size);
      const solve = prepareMorphTargetShape(mesh);
      const last = size * size - 1;
      for (const moved of [[63, 31, 32, 31, 0], [last, 0], [32, 63], [31, 32, 0]]) {
        const row = [...new Set(moved)];
        const packed = new Float64Array(3 * row.length);
        const positions = new Float64Array(mesh.positions.length);
        row.forEach((v, i) => {
          packed[3 * i + 1] = positions[3 * v + 1] = (i + 1) / 16;
        });
        const target = solve(packed, moved, undefined, (v) => {
          const i = row.indexOf(v);
          return i < 0 ? undefined : i;
        });
        const expected = new Set<number>();
        for (let i = 0; i < mesh.indices.length; i += 3) {
          const triangle = mesh.indices.slice(i, i + 3);
          if (triangle.some((v) => row.includes(v)))
            for (const v of triangle) expected.add(v);
        }
        assert.deepEqual(target.indices, [...expected].sort((a, b) => a - b));
        assert.deepEqual(target, prepareMorphTargetShape(mesh)(positions, moved));
      }
    }
  });

  test("prepares the fan once and keeps poses independent across nested and failed reads", (): void => {
    const mesh: IMesh = sheet(7);
    let reads: number = 0;
    let preparations: number = 0;
    const positions: number[] = new Proxy(mesh.positions, {
      get(target: number[], key: string | symbol): unknown {
        if (key === "length") ++preparations;
        return Reflect.get(target, key);
      },
    });
    const indices: number[] = new Proxy(mesh.indices, {
      get(target: number[], key: string | symbol): unknown {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    const shape = prepareMorphTargetShape({ ...mesh, indices, positions });
    const shift: Float64Array = new Float64Array(mesh.positions.length);
    shift[3 * 8 + 1] = 0.375;
    const moved: number[] = [17, 8, 17];
    const first: IMorphTargetShape = shape(shift, moved);
    assert.deepEqual(first, prepareMorphTargetShape(mesh)(shift, moved));
    const initial: number = reads;
    const pose: IMorphTargetPose = quarter(mesh, shift);
    const expected: IMorphTargetShape = prepareMorphTargetShape(mesh)(shift, moved, pose);
    let nested: boolean = false;
    const actual: IMorphTargetShape = shape(shift, moved, {
      ...pose,
      at(v: number, out: number[]): void {
        if (!nested) {
          nested = true;
          assert.deepEqual(shape(shift, [8, 17, 24]), prepareMorphTargetShape(mesh)(shift, [8, 17, 24]));
        }
        pose.at(v, out);
      },
    });
    assert.deepEqual(actual, expected);
    assert.throws(() => shape(shift, [8], {
      ...pose,
      at(): never { throw new Error("pose failed"); },
    }), /pose failed/);
    assert.deepEqual(shape(shift, moved), first);
    assert.equal(reads, initial);
    assert.equal(preparations, 1);
  });

  test("lists every corner of a moved triangle with its shift and the change of its normal", (): void => {
    const shape: ReturnType<typeof prepareMorphTargetShape> =
      prepareMorphTargetShape(sheet(2));
    // The square's far corner rises: one triangle tilts to -X, one to -Z.
    const shift: Float64Array = new Float64Array(12);
    shift[3 * 3 + 1] = 1;
    const r: number = Math.SQRT1_2;
    const target: IMorphTargetShape = shape(shift, [3]);
    const both: number = 1 / Math.sqrt(6);
    same(target, {
      indices: [0, 1, 2, 3],
      positions: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
      normals: [
        -both, 2 * both - 1, -both,
        0, r - 1, -r,
        -r, r - 1, 0,
        -both, 2 * both - 1, -both,
      ],
    });
    // The next target starts from the rest surface again.
    same(shape(new Float64Array(12), [3]), {
      indices: [0, 1, 2, 3],
      positions: new Array<number>(12).fill(0),
      normals: new Array<number>(12).fill(0),
    });
  });

  test("a target of one corner leaves the rest of the sheet alone, however large", (): void => {
    const shift: Float64Array = new Float64Array(3 * 400);
    shift[1] = 0.5;
    const near: IMorphTargetShape = prepareMorphTargetShape(sheet(20))(
      shift,
      [0],
    );
    assert.deepEqual(near.indices, [0, 1, 20, 21]);
  });

  test("a target of a pose is shaded in that pose and carried back", (): void => {
    const mesh: IMesh = sheet(4);
    const shape: ReturnType<typeof prepareMorphTargetShape> =
      prepareMorphTargetShape(mesh);
    const shift: Float64Array = new Float64Array(mesh.positions.length);
    shift[3 * 5 + 1] = 0.4;
    const plain: IMorphTargetShape = shape(shift, [5]);
    same(shape(shift, [5], quarter(mesh, shift)), plain);
    // A shift that the pose undoes leaves a flat surface with its rest normals.
    same(
      shape(shift, [5], {
        at: (v: number, out: number[]): void => {
          out.splice(0, 3, ...mesh.positions.slice(3 * v, 3 * v + 3));
        },
        back: (_v: number, n: readonly number[], out: number[]): void => {
          out.splice(0, 3, ...n);
        },
      }),
      { ...plain, normals: plain.normals.map((): number => 0) },
    );
  });

  test.each([
    ["sphere", (y: number): number => Math.sqrt(1 - y * y)],
    ["tube", (): number => 1],
  ])("a %s keeps its normals when it grows and turns them when it turns", (_name: string, radius: (y: number) => number): void => {
    const mesh: IMesh = round(radius);
    const count: number = mesh.positions.length / 3;
    const all: number[] = Array.from({ length: count }, (_, v: number) => v);
    const shape: ReturnType<typeof prepareMorphTargetShape> =
      prepareMorphTargetShape(mesh);
    const rest: IMorphTargetShape = shape(
      new Float64Array(3 * count),
      all,
    );
    // Without rest normals the change is the normal itself, and it points out.
    for (const v of all) {
      const n: number[] = rest.normals.slice(3 * v, 3 * v + 3);
      const p: number[] = mesh.positions.slice(3 * v, 3 * v + 3);
      assert.ok(nclose(Math.hypot(...n), 1, 1e-12));
      assert.ok(n[0]! * p[0]! + n[1]! * p[1]! + n[2]! * p[2]! > 0);
    }
    const grown: Float64Array = Float64Array.from(mesh.positions);
    assert.ok(
      shape(grown, all).normals.every((n: number, i: number): boolean =>
        nclose(n, rest.normals[i]!, 1e-12),
      ),
    );
    // A half turn about Y changes the sign of X and Z.
    const half: Float64Array = Float64Array.from(
      mesh.positions,
      (p: number, i: number): number => (i % 3 === 1 ? 0 : -2 * p),
    );
    assert.ok(
      shape(half, all).normals.every((n: number, i: number): boolean =>
        nclose(n, (i % 3 === 1 ? 1 : -1) * rest.normals[i]!, 1e-12),
      ),
    );
  });

  test("a surface folded flat to nothing keeps its rest normals", (): void => {
    const mesh: IMesh = sheet(2);
    const flat: Float64Array = Float64Array.from(
      mesh.positions,
      (p: number, i: number): number => (i % 3 === 2 ? -p : 0),
    );
    assert.deepEqual(
      prepareMorphTargetShape(mesh)(flat, [0, 1, 2, 3]).normals,
      new Array<number>(12).fill(0),
    );
  });

  test("uses single Math.sqrt(u2 * v2) per triangle instead of two hypotBinary64 calls", (): void => {
    const mesh: IMesh = sheet(10);
    const count: number = mesh.positions.length / 3;
    const all: number[] = Array.from({ length: count }, (_, v: number) => v);
    const shape = prepareMorphTargetShape(mesh);
    const shift: Float64Array = new Float64Array(mesh.positions.length);
    shift[1] = 0.25;
    const origSqrt: (x: number) => number = Math.sqrt;
    let sqrtCalls: number = 0;
    Math.sqrt = (x: number): number => {
      ++sqrtCalls;
      return origSqrt(x);
    };
    try {
      const target = shape(shift, all);
      assert.equal(target.indices.length, count);
    } finally {
      Math.sqrt = origSqrt;
    }
    // 162 triangles * 1 sqrt + 100 vertices * 1 sqrt = 262 (old code called 2*162 + 100 = 424).
    assert.ok(sqrtCalls <= 280, `expected <= 280 Math.sqrt calls, got ${sqrtCalls}`);
  });

  test("a tiny nonzero face keeps its independent unit normal and cancellation falls back to rest", (): void => {
    // Two triangles share the edge from (0,0,0) to (1,0,0) and face nearly opposite ways.
    const mesh: IMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0.5, 1, 0, 0.5, -1, 0],
      normals: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      indices: [0, 1, 2, 0, 1, 3],
    };
    const shape = prepareMorphTargetShape(mesh);
    for (const [delta, expected] of [[1e-12, [0, 0, 1]], [1e-16, [0, 0, 0]]] as const) {
      const shift: Float64Array = new Float64Array(mesh.positions.length);
      shift[3 * 3 + 1] = delta;
      const target: IMorphTargetShape = shape(shift, [0, 1, 2, 3]);
      const at: number = 3 * target.indices.indexOf(0);
      for (let k: number = 0; k < 3; ++k)
        assert.ok(Math.abs(target.normals[at + k]! - expected[k]!) < 1e-12,
          `${delta}: ${k} is ${target.normals[at + k]}`);
    }
    // A tiny tilted sheet uses the independent unit normal of its incident faces.
    const small: IMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1],
      normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
      indices: [0, 2, 3, 0, 3, 1],
    };
    const h: number = 1e-8;
    const length: number = Math.sqrt(4 + 2 * h * h);
    const tilted: IMorphTargetShape = prepareMorphTargetShape(small)(
      Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, h, 0),
      [3],
    );
    const at: number = 3 * tilted.indices.indexOf(3);
    const unit: readonly number[] = [-h / length, 2 / length, -h / length];
    for (let k: number = 0; k < 3; ++k)
      assert.ok(Math.abs(tilted.normals[at + k]! - (unit[k]! - (k === 1 ? 1 : 0))) < 1e-12,
        `tiny ${k}: ${tilted.normals[at + k]} at ${at} of ${JSON.stringify(tilted.normals)}`);
  });
});
