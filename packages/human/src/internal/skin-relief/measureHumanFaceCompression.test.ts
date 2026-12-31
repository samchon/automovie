import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieMeshMorphTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanFaceCompression } from "./IHumanFaceCompression";
import { measureHumanFaceCompression } from "./measureHumanFaceCompression";
import { prepareHumanCompressionWrinkles } from "./prepareHumanCompressionWrinkles";

/** A flat square patch in the XY plane facing +Z, edge `span` metres. */
function makePatch(cells: number, span: number): {
  positions: Float64Array;
  indices: Uint32Array;
} {
  const n: number = cells + 1;
  const positions: Float64Array = new Float64Array(3 * n * n);
  const indices: Uint32Array = new Uint32Array(6 * cells * cells);
  for (let j: number = 0; j < n; ++j)
    for (let i: number = 0; i < n; ++i) {
      const v: number = j * n + i;
      positions[3 * v] = (i / cells - 0.5) * span;
      positions[3 * v + 1] = (j / cells - 0.5) * span;
      positions[3 * v + 2] = 0;
    }
  let k: number = 0;
  for (let j: number = 0; j < cells; ++j)
    for (let i: number = 0; i < cells; ++i) {
      const a: number = j * n + i;
      const b: number = a + 1;
      const c: number = a + n;
      const d: number = c + 1;
      indices[k++] = a;
      indices[k++] = b;
      indices[k++] = d;
      indices[k++] = a;
      indices[k++] = d;
      indices[k++] = c;
    }
  return { positions, indices };
}

/** Create a smooth localized compression target shortening the patch along unit angle `theta`. */
function makeCompressionTarget(
  positions: Float64Array,
  theta: number,
  amount: number,
  center: readonly [number, number] = [0, 0],
  radius: number = 0.03,
): IAutoMovieMeshMorphTarget {
  const cx: number = AutoMovieGeometryMath.cos(theta);
  const cy: number = AutoMovieGeometryMath.sin(theta);
  const count: number = positions.length / 3;
  const deltas: Float32Array = new Float32Array(positions.length);
  for (let v: number = 0; v < count; ++v) {
    const x: number = positions[3 * v]! - center[0];
    const y: number = positions[3 * v + 1]! - center[1];
    const r2: number = (x * x + y * y) / (radius * radius);
    const falloff: number = AutoMovieGeometryMath.exp(-r2);
    const along: number = x * cx + y * cy;
    const shift: number = -amount * along * falloff;
    deltas[3 * v] = shift * cx;
    deltas[3 * v + 1] = shift * cy;
  }
  return { name: "customAction", positions: deltas, normals: null };
}

test.each([8, 16])("Evaluate sparse transport of rest detail through stable facial patches at %i cells", (cells) => {
  const span = 1 / 16;
  const { positions, indices } = makePatch(cells, span);
  const count = positions.length / 3;
  const corners = [0, cells, count - 1, count - 1 - cells];
  const point = (v: number): AutoMovieVector3Tuple =>
    [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
  // The two coarse right triangles have equal rest area. Detail is
  // normal to the patch, so only the third column of F is needed.
  const detail = new Float64Array(count);
  const weights = new Float64Array(3 * count);
  const column = new Uint8Array(3 * count);
  let nonzeros = 0;
  for (let v = 0; v < count; ++v) {
    const [x, y] = point(v);
    const u = x / span + 0.5;
    const w = y / span + 0.5;
    weights.set([1 - Math.max(u, w), Math.abs(u - w), Math.min(u, w)], 3 * v);
    column.set([0, u > w ? 1 : 3, 2], 3 * v);
    positions[3 * v + 2] = detail[v] = Math.min(u, 1 - u, w, 1 - w) / 256;
    for (let i = 3 * v; i < 3 * v + 3; ++i) if (weights[i]) ++nonzeros;
  }
  assert.equal(weights.byteLength + column.byteLength + detail.byteLength, 35 * count);
  // The first and last weights vanish on two outer edges apiece.
  // The middle weight vanishes on the common diagonal.
  assert.equal(nonzeros, 3 * count - 2 * (2 * cells + 1) - (cells + 1));
  const full = (pose: (p: AutoMovieVector3Tuple) => AutoMovieVector3Tuple) =>
    Array.from({ length: count }, (_, v) => pose(point(v)));
  const transport = (controls: AutoMovieVector3Tuple[]) => {
    const [a, b, c, d] = controls;
    const one = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(b!, a!), AutoMovieGeometrySolidVector.sub(c!, a!)));
    const two = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(c!, a!), AutoMovieGeometrySolidVector.sub(d!, a!)));
    if (!one || !two) return undefined;
    const shared = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(one, two), 0.5);
    if (AutoMovieGeometrySolidVector.norm(shared) < 1e-8) return undefined;
    const normals = [shared, one, shared, two];
    let visits = 0;
    const moved = Array.from({ length: count }, (_, v) => {
      let p: AutoMovieVector3Tuple = [0, 0, 0];
      for (let i = 3 * v; i < 3 * v + 3; ++i) {
        const weight = weights[i]!;
        if (!weight) continue;
        ++visits;
        const k = column[i]!;
        p = AutoMovieGeometrySolidVector.add(p, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(controls[k]!, AutoMovieGeometrySolidVector.scale(normals[k]!, detail[v]!)), weight));
      }
      return p;
    });
    assert.equal(visits, nonzeros);
    return moved;
  };
  const measure = (posed: AutoMovieVector3Tuple[]) => measureHumanFaceCompression(positions, indices, [{
    name: "customAction", normals: null,
    positions: Float32Array.from(posed.flatMap((p, v) => AutoMovieGeometrySolidVector.sub(p, point(v)))),
  }]);
  const normal = (mesh: AutoMovieVector3Tuple[], i: number) => {
    const a = mesh[indices[i]!]!;
    const b = mesh[indices[i + 1]!]!;
    const c = mesh[indices[i + 2]!]!;
    return AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(b, a), AutoMovieGeometrySolidVector.sub(c, a)))!;
  };
  const check = (posed: AutoMovieVector3Tuple[]) => {
    const moved = transport(corners.map((v) => posed[v]!))!;
    for (let i = 0; i < indices.length; i += 3)
      assert.ok(AutoMovieGeometrySolidVector.dot(normal(moved, i), normal(posed, i)) > 1 - 1e-12);
    assert.deepEqual(moved, posed);
    assert.deepEqual(measure(moved), measure(posed));
    return moved;
  };
  const rest = check(full((p) => p));
  // Stay below the physical displacement limit of the compression reader.
  check(full(([x, y, z]) => [x, 1 / 64 - z, y]));
  check(full(([x, y, z]) => [0.75 * x, y, z]));
  const [a, b, c] = corners.map(point);
  assert.equal(transport([a!, b!, c!, b!]), undefined, "opposed face normals cancel");
  assert.equal(transport([a!, a!, c!, b!]), undefined, "a lost triangle has no frame");
  // A localized expression is not determined by the four corners.
  const expression = makeCompressionTarget(positions, 0, 0.4);
  const posed = rest.map((p, v): AutoMovieVector3Tuple => [p[0] + expression.positions[3 * v]!, p[1], p[2]]);
  const missed = transport(corners.map((v) => posed[v]!))!;
  assert.ok(Math.max(...missed.map((p, v) => AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(p, posed[v]!)))) > 0.0001);
  let normalError = 0;
  for (let i = 0; i < indices.length; i += 3)
    normalError = Math.max(normalError, AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(normal(missed, i), normal(posed, i))));
  assert.ok(normalError > 0);
  assert.notDeepEqual(measure(missed), measure(posed));
  assert.deepEqual(check(full((p) => p)), rest);
});

describe("compression-driven facial wrinkles (#6065)", (): void => {
  test.each([8, 16])("measures the rest frame of each of %i shared triangles once", (count): void => {
    const rest: number[] = [];
    const faces: number[] = [];
    const moved: number[] = [];
    for (let i = 0; i <= count; ++i) {
      const v = rest.length / 3;
      const y = i * 0.02;
      rest.push(0, y, 0, 0.01, y, 0, 0, y + 0.01, 0);
      faces.push(v, v + 1, v + 2);
      if (i < count) moved.push(v + 1);
    }
    const single = (distance: number): IAutoMovieMeshMorphTarget => ({
      name: String(distance),
      indices: Uint32Array.from(moved),
      positions: Float32Array.from(moved.flatMap(() => [distance, 0, 0])),
      normals: null,
    });
    const expected = measureHumanFaceCompression(rest, faces, [single(-0.002)]);
    assert.ok(expected.active);
    const work: number[] = [];
    for (const n of [4, 8]) {
      let reads = 0;
      const counted = new Proxy(rest, {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/u.test(key)) {
            assert.ok(Number(key) < 9 * count, "the last triangle stayed still");
            ++reads;
          }
          return Reflect.get(target, key);
        },
      });
      const edits = Array.from({ length: n }, (_, i) => single(-0.002 * (i + 1) / n));
      assert.deepEqual(measureHumanFaceCompression(counted, faces, edits), expected);
      assert.deepEqual(measureHumanFaceCompression(rest, faces, edits.reverse()), expected);
      work.push(reads);
    }
    assert.ok(work.every((reads) => reads <= 9 * count), JSON.stringify({ count, work }));
  });

  test("only the first ring inherits the compressed triangle's direction with its strain", (): void => {
    const positions = [0, 0, 0, 0.01, 0, 0, 0, 0.01, 0, 0.01, 0.01, 0, 0.02, 0.01, 0];
    const indices = [0, 1, 2, 1, 3, 2, 1, 4, 3];
    const shift: Float32Array = Float32Array.of(0.002, 0, 0);
    const dense = new Float32Array(positions.length);
    dense.set(shift);
    const field = measureHumanFaceCompression(positions, indices, [
      { name: "shorten", positions: shift, indices: Uint32Array.of(0), normals: null },
    ]);
    assert.deepEqual(field, measureHumanFaceCompression(positions, indices, [
      { name: "shorten", positions: dense, normals: null },
    ]));
    assert.ok(Math.abs(field.strain[3]! - 0.35 * 3 / 4) < 1e-6);
    const dot = field.axis[0]! * field.axis[9]! + field.axis[1]! * field.axis[10]!;
    assert.ok(Math.abs(dot) > 1 - 1e-6);
    assert.ok(field.strain[4]! > 0);
    const extended = measureHumanFaceCompression([...positions, 0.02, 0.02, 0], [...indices, 3, 4, 5], [
      { name: "shorten", positions: shift, indices: Uint32Array.of(0), normals: null },
    ]);
    assert.equal(extended.strain[5], 0);
    assert.deepEqual(extended.axis.slice(15), new Float32Array(3));
  });

  test("measures principal compressive strain and direction along arbitrary axes without zone names", (): void => {
    const { positions, indices } = makePatch(20, 0.1);
    for (const angleDeg of [0, 45, 90]) {
      const theta: number = (angleDeg * Math.PI) / 180;
      const target: IAutoMovieMeshMorphTarget = makeCompressionTarget(positions, theta, 0.12);
      const field: IHumanFaceCompression = measureHumanFaceCompression(positions, indices, [target]);
      assert.ok(field.active);
      // Center vertex is strongly compressed; far corner stays uncompressed.
      const center: number = 10 * 21 + 10;
      const corner: number = 0;
      assert.ok(field.strain[center]! > 0.7, `angle ${angleDeg}: center strain ${field.strain[center]}`);
      assert.equal(field.strain[corner], 0, `angle ${angleDeg}: corner strain ${field.strain[corner]}`);
      // Principal compression axis aligns with (cos theta, sin theta, 0) up to sign.
      const dot: number = Math.abs(
        field.axis[3 * center]! * AutoMovieGeometryMath.cos(theta) + field.axis[3 * center + 1]! * AutoMovieGeometryMath.sin(theta),
      );
      assert.ok(dot > 0.99, `angle ${angleDeg}: axis alignment ${dot}`);
    }
  });

  test("forms wrinkles perpendicular to compression with higher variation across the compression axis than along it", (): void => {
    const normal: readonly number[] = [0, 0, 1];
    const wrinkle = prepareHumanCompressionWrinkles(1, 42);
    for (const angleDeg of [0, 45, 90]) {
      const theta: number = (angleDeg * Math.PI) / 180;
      const compAxis: readonly number[] = [AutoMovieGeometryMath.cos(theta), AutoMovieGeometryMath.sin(theta), 0];
      const ridgeAxis: readonly number[] = [-AutoMovieGeometryMath.sin(theta), AutoMovieGeometryMath.cos(theta), 0];
      // Measure variation moving along compression axis vs along perpendicular ridge axis.
      const sample = (s: number, t: number): number =>
        wrinkle(
          [s * compAxis[0]! + t * ridgeAxis[0]!, s * compAxis[1]! + t * ridgeAxis[1]!, 0],
          normal,
          1,
          compAxis,
        );
      let acrossVar: number = 0;
      let alongVar: number = 0;
      for (let i: number = -20; i < 20; ++i) {
        const a: number = i * 0.0005;
        const b: number = (i + 1) * 0.0005;
        acrossVar += Math.abs(sample(b, 0) - sample(a, 0));
        alongVar += Math.abs(sample(0, b) - sample(0, a));
      }
      assert.ok(acrossVar > 3 * alongVar, `angle ${angleDeg}: across=${acrossVar}, along=${alongVar}`);
    }
  });

  test("the same forehead keeps its folds when raised and a small turn of strain cannot add a ridge", (): void => {
    const normal = [1, 0, 0];
    const lower = prepareHumanCompressionWrinkles(1, 23, [0.09, 1.5, 0]);
    const taller = prepareHumanCompressionWrinkles(1, 23, [0.09, 1.75, 0]);
    let peak: number = 0;
    let change: number = 0;
    for (let i: number = -50; i <= 50; ++i) {
      const point = [0.09, 1.56, i * 0.0002];
      for (const y of [-1, -0.5, 0, 0.5, 1]) {
        const base = lower(point, normal, 1, [0, y, 1]);
        assert.equal(taller([0.09, 1.81, point[2]!], normal, 1, [0, y, 1]), base);
        peak = Math.max(peak, Math.abs(base));
        change = Math.max(change, Math.abs(base - lower(point, normal, 1, [0, y + 0.0015, 1])));
      }
    }
    // At 1.6 m a direction change of 0.0015 used to move the 4.8 mm wave
    // by half a cycle. Bound the variation against the same skin's relief.
    assert.ok(peak > 0.0003);
    assert.ok(change < 0.05 * peak, `${change} over ${peak}`);
  });

  test("stays flat where uncompressed, deepens with wrinkles share, and ignores driven or unphysical targets", (): void => {
    const { positions, indices } = makePatch(12, 0.08);
    // Uncompressed point returns zero relief.
    const [young, old] = [0, 1].map((share) => prepareHumanCompressionWrinkles(share, 7));
    assert.equal(old!([0, 0, 0], [0, 0, 1], 0, [1, 0, 0]), 0);
    // Depth scales monotonically from young (wrinkles=0) to aged (wrinkles=1).
    let youngPeak: number = 0;
    let oldPeak: number = 0;
    for (let i: number = 0; i < 40; ++i) {
      const p: readonly number[] = [i * 0.0003, 0, 0];
      youngPeak = Math.max(youngPeak, Math.abs(young!(p, [0, 0, 1], 1, [1, 0, 0])));
      oldPeak = Math.max(oldPeak, Math.abs(old!(p, [0, 0, 1], 1, [1, 0, 0])));
    }
    assert.ok(youngPeak > 0 && oldPeak > 10 * youngPeak, `young=${youngPeak}, old=${oldPeak}`);
    // Driven pose correctives (weight defined) and unphysical warps (> 0.08 m) are ignored.
    const driven: IAutoMovieMeshMorphTarget = {
      ...makeCompressionTarget(positions, 0, 0.12),
      weight: {
        factors: [
          {
            coordinate: { of: "driven" },
            curve: { points: [{ source: 0, output: 0 }, { source: 1, output: 1 }] },
          },
        ],
      },
    };
    let reads = 0;
    const counted = new Proxy(Array.from(indices), {
      get(values, key) {
        if (key !== "length") ++reads;
        return Reflect.get(values, key);
      },
    });
    assert.equal(measureHumanFaceCompression(positions, counted, [driven]).hasExpressions, false);
    assert.equal(reads, 0);
    const huge: IAutoMovieMeshMorphTarget = {
      name: "synthetic",
      positions: Float32Array.from(positions, (v: number): number => 2 * v),
      normals: null,
    };
    const ignored: IHumanFaceCompression = measureHumanFaceCompression(positions, indices, [driven, huge]);
    assert.equal(ignored.active, false);
    assert.equal(ignored.hasExpressions, false);

    // Direct targets that are neutral (all-zero), translate, or monotonically stretch mark
    // hasExpressions=true with zero strain so callers never fall back to fixed anatomical zones.
    const neutral: IAutoMovieMeshMorphTarget = {
      name: "neutralDirect",
      positions: new Float32Array(positions.length),
      normals: null,
    };
    const translate: IAutoMovieMeshMorphTarget = {
      name: "shiftOnly",
      positions: Float32Array.from({ length: positions.length }, (_: unknown, i: number): number => i % 3 === 0 ? 0.005 : 0),
      normals: null,
    };
    const stretch: IAutoMovieMeshMorphTarget = {
      name: "pureStretch",
      positions: Float32Array.from(
        { length: positions.length },
        (_: unknown, i: number): number => i % 3 === 0 ? 0.12 * positions[i]! : 0,
      ),
      normals: null,
    };
    for (const target of [neutral, translate, stretch]) {
      const result: IHumanFaceCompression = measureHumanFaceCompression(positions, indices, [target]);
      assert.equal(result.hasExpressions, true, `${target.name}: hasExpressions`);
      assert.equal(result.active, false, `${target.name}: active`);
      assert.ok(result.strain.every((s: number): boolean => s === 0), `${target.name}: zero strain`);
    }
  });

  test("is strictly sign-invariant when the principal compression axis flips sign", (): void => {
    const normal: readonly number[] = [0, 0, 1];
    const samples: readonly (readonly [readonly number[], readonly number[]])[] = [
      [[0.012, -0.007, 0.003], [1, 0, 0]],
      [[-0.021, 0.014, 0.005], [0.6, 0.8, 0]],
      [[0.003, 0.019, -0.002], [0.3, -0.95, 0.08]],
    ];
    const wrinkle = prepareHumanCompressionWrinkles(0.9, 1337);
    for (const [pt, axis] of samples) {
      const pos: number = wrinkle(pt, normal, 0.85, axis);
      const neg: number = wrinkle(pt, normal, 0.85, [-axis[0]!, -axis[1]!, -axis[2]!]);
      assert.equal(pos, neg);
    }
  });

  test("gives a point the same height whatever was asked before it", (): void => {
    const points: number[][] = Array.from({ length: 60 }, (_, i): number[] => [0.004 * (i % 11), 0.003 * (i % 7) - 0.01, 0.002 * i]);
    const walked = prepareHumanCompressionWrinkles(0.5, 9);
    for (const point of points)
      assert.equal(walked(point, [0, 0, 1], 1, [1, 0, 0]), prepareHumanCompressionWrinkles(0.5, 9)(point, [0, 0, 1], 1, [1, 0, 0]));
  });

  test("yields identical unsigned compression axes and wrinkle relief regardless of target order", (): void => {
    // 10 mm right triangle in XY with two direct targets of opposing eigenvector representatives.
    const positions: Float64Array = new Float64Array([
      0, 0, 0,
      0.01, 0, 0,
      0, 0.01, 0,
    ]);
    const indices: Uint32Array = new Uint32Array([0, 1, 2]);
    const makeLinear = (name: string, s: number, ax: number, ay: number): IAutoMovieMeshMorphTarget => {
      const deltas: Float32Array = new Float32Array(positions.length);
      for (let v: number = 0; v < 3; ++v) {
        const x: number = positions[3 * v]!;
        const y: number = positions[3 * v + 1]!;
        const dot: number = ax * x + ay * y;
        deltas[3 * v] = -s * dot * ax;
        deltas[3 * v + 1] = -s * dot * ay;
      }
      return { name, positions: deltas, normals: null };
    };
    const weak: IAutoMovieMeshMorphTarget = makeLinear("weak", 0.08, -0.1, Math.sqrt(0.99));
    const strong: IAutoMovieMeshMorphTarget = makeLinear("strong", 0.09, -0.1, -Math.sqrt(0.99));

    const forward: IHumanFaceCompression = measureHumanFaceCompression(positions, indices, [weak, strong]);
    const reversed: IHumanFaceCompression = measureHumanFaceCompression(positions, indices, [strong, weak]);
    assert.equal(forward.active, true);
    assert.equal(reversed.active, true);
    assert.deepEqual(forward.strain, reversed.strain);
    const wrinkle = prepareHumanCompressionWrinkles(1, 77);
    for (let v: number = 0; v < 3; ++v) {
      const a0: readonly number[] = [forward.axis[3 * v]!, forward.axis[3 * v + 1]!, forward.axis[3 * v + 2]!];
      const a1: readonly number[] = [reversed.axis[3 * v]!, reversed.axis[3 * v + 1]!, reversed.axis[3 * v + 2]!];
      const alignment: number = Math.abs(a0[0]! * a1[0]! + a0[1]! * a1[1]! + a0[2]! * a1[2]!);
      assert.ok(alignment > 1 - 1e-6, `vertex ${v}: order rotated axis (|dot|=${alignment})`);
      const pt: readonly number[] = [positions[3 * v]! + 0.002, positions[3 * v + 1]! + 0.003, 0];
      const r0: number = wrinkle(pt, [0, 0, 1], forward.strain[v]!, a0);
      const r1: number = wrinkle(pt, [0, 0, 1], reversed.strain[v]!, a1);
      assert.ok(Math.abs(r0 - r1) <= 1e-9, `vertex ${v}: relief mismatch ${r0} vs ${r1}`);
    }
  });
});
