import type {
  IAutoMovieIrradianceProbe,
  IAutoMovieProjectIrradianceProbe,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryFilmShading } from "./AutoMovieGeometryFilmShading";

const CUBE_AXES: readonly {
  readonly forward: { x: number; y: number; z: number };
  readonly right: { x: number; y: number; z: number };
  readonly up: { x: number; y: number; z: number };
}[] = [
  { forward: { x: 1, y: 0, z: 0 }, right: { x: 0, y: 0, z: -1 }, up: { x: 0, y: 1, z: 0 } },
  { forward: { x: -1, y: 0, z: 0 }, right: { x: 0, y: 0, z: 1 }, up: { x: 0, y: 1, z: 0 } },
  { forward: { x: 0, y: 1, z: 0 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 0, z: -1 } },
  { forward: { x: 0, y: -1, z: 0 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 0, z: 1 } },
  { forward: { x: 0, y: 0, z: 1 }, right: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } },
  { forward: { x: 0, y: 0, z: -1 }, right: { x: -1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } },
];

function uniformCube(
  size: number,
  r: number,
  g: number,
  b: number,
  back: boolean = false,
): IAutoMovieProjectIrradianceProbe.IFace[] {
  const count: number = size * size;
  return CUBE_AXES.map((axes) => ({
    ...axes,
    radiance: new Float32Array(count * 4).map((_, i) =>
      i % 4 === 0 ? r : i % 4 === 1 ? g : i % 4 === 2 ? b : 1,
    ),
    backFaces: new Uint8Array(count).fill(back ? 1 : 0),
  }));
}

describe("AutoMovieGeometryFilmShading", (): void => {
  test("autoMovieIrradianceGrid spans exact whole-multiple boxes in X-Y-Z order across scales", (): void => {
    const grid = AutoMovieGeometryFilmShading.autoMovieIrradianceGrid({
      min: { x: 0, y: 1, z: -2 },
      max: { x: 3, y: 2, z: 0 },
      spacing: 1,
      layer: 1,
      revision: "v1",
    });
    assert.deepEqual(grid.counts, { x: 4, y: 2, z: 3 });
    assert.equal(grid.positions.length, 24);
    assert.deepEqual(grid.positions[0], [0, 1, -2]);
    assert.deepEqual(grid.positions[1], [1, 1, -2]);
    assert.deepEqual(grid.positions[4], [0, 2, -2]);
    assert.deepEqual(grid.positions[23], [3, 2, 0]);
  });

  test("autoMovieSphericalBasis satisfies band-0..2 normalization on cardinal and diagonal directions", (): void => {
    const c0: number = Math.sqrt(1 / (4 * Math.PI));
    for (const [x, y, z] of [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
      [1 / Math.sqrt(3), -1 / Math.sqrt(3), 1 / Math.sqrt(3)],
    ] as const) {
      const b: number[] = AutoMovieGeometryFilmShading.autoMovieSphericalBasis(x, y, z);
      assert.equal(b.length, 9);
      assert.ok(Math.abs(b[0]! - c0) < 1e-6);
      const sumSq: number = b.reduce((s, v) => s + v * v, 0);
      assert.ok(Math.abs(sumSq - 9 / (4 * Math.PI)) < 1e-5);
    }
  });

  test("autoMovieSliceVisibility returns 1 for an unobstructed view-facing slice and 0 when fully occluded", (): void => {
    assert.ok(
      Math.abs(
        AutoMovieGeometryFilmShading.autoMovieSliceVisibility(0, 1, -Math.PI / 2, Math.PI / 2) - 1,
      ) < 1e-12,
    );
    assert.ok(
      Math.abs(AutoMovieGeometryFilmShading.autoMovieSliceVisibility(0, 1, 0, 0)) < 1e-12,
    );
    assert.ok(
      Math.abs(
        AutoMovieGeometryFilmShading.autoMovieSliceVisibility(0, 0.5, -Math.PI / 2, Math.PI / 2) -
          0.5,
      ) < 1e-12,
    );
  });

  test("projectAutoMovieIrradianceProbe, autoMovieIrradianceOf, and sampleAutoMovieIrradianceVolume recover pi * L irradiance and filter invalid probes", (): void => {
    const probe: IAutoMovieIrradianceProbe =
      AutoMovieGeometryFilmShading.projectAutoMovieIrradianceProbe({
        size: 8,
        faces: uniformCube(8, 2, 4, 6),
      });
    assert.equal(probe.valid, true);
    const irr = AutoMovieGeometryFilmShading.autoMovieIrradianceOf(probe, { x: 0, y: 5, z: 0 });
    assert.ok(Math.abs(irr[0] - 2 * Math.PI) < 1e-2);
    assert.ok(Math.abs(irr[1] - 4 * Math.PI) < 1e-2);
    assert.ok(Math.abs(irr[2] - 6 * Math.PI) < 1e-2);

    const invalidProbe: IAutoMovieIrradianceProbe =
      AutoMovieGeometryFilmShading.projectAutoMovieIrradianceProbe({
        size: 4,
        faces: uniformCube(4, 1, 1, 1, true),
      });
    assert.equal(invalidProbe.valid, false);

    const sampled = AutoMovieGeometryFilmShading.sampleAutoMovieIrradianceVolume({
      volume: {
        min: { x: 0, y: 0, z: 0 },
        spacing: 2,
        counts: { x: 2, y: 1, z: 1 },
        probes: [probe, invalidProbe],
      },
      point: { x: 1, y: 0, z: 0 },
      normal: { x: 0, y: 1, z: 0 },
    });
    assert.ok(Math.abs(sampled[0] - irr[0]) < 1e-6);
    assert.ok(Math.abs(sampled[1] - irr[1]) < 1e-6);
    assert.ok(Math.abs(sampled[2] - irr[2]) < 1e-6);

    const noneValid = AutoMovieGeometryFilmShading.sampleAutoMovieIrradianceVolume({
      volume: {
        min: { x: 0, y: 0, z: 0 },
        spacing: 2,
        counts: { x: 1, y: 1, z: 1 },
        probes: [invalidProbe],
      },
      point: { x: 10, y: 0, z: 0 },
      normal: { x: 0, y: 1, z: 0 },
    });
    assert.deepEqual(noneValid, [0, 0, 0]);

    assert.throws(() =>
      AutoMovieGeometryFilmShading.projectAutoMovieIrradianceProbe({
        size: 0,
        faces: uniformCube(1, 1, 1, 1),
      }),
    );
  });
});

test("irradiance rejects non-finite normals before reading coefficients", () => {
  const api = AutoMovieGeometryFilmShading;
  const probe = api.projectAutoMovieIrradianceProbe({ size: 2, faces: uniformCube(2, 1, 2, 3) });
  let reads = 0;
  const counted = { valid: true, get coefficients() { ++reads; return probe.coefficients; } };
  const origin = { x: 0, y: 0, z: 0 };
  for (const x of [NaN, Infinity, -Infinity, 0]) {
    const normal = { ...origin, x };
    assert.deepEqual(api.autoMovieIrradianceOf(counted, normal), [0, 0, 0]);
    assert.deepEqual(api.sampleAutoMovieIrradianceVolume({
      point: origin, normal,
      volume: { min: origin, spacing: 1, counts: { x: 1, y: 1, z: 1 }, probes: [counted] },
    }), [0, 0, 0]);
  }
  assert.equal(reads, 0);
});

test("irradiance shares the solid angles of the cube and the receiver basis of a volume", () => {
  const api = AutoMovieGeometryFilmShading;
  const sqrt = Math.sqrt;
  const failures: string[] = [];
  for (const size of [4, 8]) {
    const faces = uniformCube(size, 1, 2, 3);
    let roots = 0;
    try {
      Math.sqrt = (x) => { ++roots; return sqrt(x); };
      const probe = api.projectAutoMovieIrradianceProbe({ size, faces });
      // One unit direction per texel and one angle per face-grid corner.
      const budget = 6 * size * size + (size + 1) ** 2;
      if (roots > budget) failures.push(size + " cube: " + roots + "/" + budget);
      const normal = { x: -1, y: 2, z: 3 };
      const expected = api.autoMovieIrradianceOf(probe, normal);
      assert.ok(Math.abs(expected[0] - Math.PI) < 1e-5);
      roots = 0;
      const actual = api.sampleAutoMovieIrradianceVolume({
        point: { x: 0.5, y: 0.5, z: 0.5 }, normal,
        volume: {
          min: { x: 0, y: 0, z: 0 }, spacing: 1, counts: { x: 2, y: 2, z: 2 },
          probes: Array.from({ length: 8 }, () => probe),
        },
      });
      if (roots > 1) failures.push(size + " volume: " + roots + "/1");
      actual.forEach((v, i) => assert.ok(Math.abs(v - expected[i]!) <= 8 * Number.EPSILON * Math.abs(v)));
    } finally {
      Math.sqrt = sqrt;
    }
  }
  assert.deepEqual(failures, []);
});

test("fractional probe spans, signed harmonics and distinct trilinear neighbours", () => {
  const api = AutoMovieGeometryFilmShading;
  const min = { x: 0, y: 0, z: 0 };
  const props = { min, spacing: 0.1, layer: 1, revision: "grid" };
  const grid = api.autoMovieIrradianceGrid({ ...props, max: { x: 0.3, y: 0.29, z: 0 } });
  assert.deepEqual(grid.counts, { x: 4, y: 3, z: 1 });
  const max = { x: 0.3, y: 0.29, z: 0 };
  props.spacing = 0.2;
  assert.deepEqual(api.autoMovieIrradianceGrid({ ...props, max }).counts, { x: 2, y: 2, z: 1 });
  props.spacing = 0.1;
  assert.deepEqual(api.autoMovieIrradianceGrid({ ...props, max }), grid);
  assert.throws(() => api.autoMovieIrradianceGrid({
    ...props, max: { ...min, x: 2 ** 53 },
  }), RangeError);
  const x = -2 / 7, y = 3 / 7, z = -6 / 7;
  const reference = [
    1, Math.sqrt(3) * y, Math.sqrt(3) * z, Math.sqrt(3) * x,
    Math.sqrt(15) * x * y, Math.sqrt(15) * y * z, Math.sqrt(5) * (3 * z * z - 1) / 2,
    Math.sqrt(15) * x * z, Math.sqrt(15) * (x * x - y * y) / 2,
  ];
  api.autoMovieSphericalBasis(x, y, z).forEach((value, i) =>
    assert.ok(Math.abs(value - reference[i]! / Math.sqrt(4 * Math.PI)) < 1e-6));
  const probes = Array.from({ length: 8 }, (_, i) => {
    const coefficients = new Array<number>(27).fill(0);
    coefficients.splice(0, 3, i & 1, (i >> 1) & 1, (i >> 2) & 1);
    return { valid: true, coefficients };
  });
  const point = { x: 0.125, y: 0.375, z: 0.75 };
  const result = api.sampleAutoMovieIrradianceVolume({
    volume: { min, spacing: 1, counts: { x: 2, y: 2, z: 2 }, probes },
    point, normal: { x, y, z },
  });
  [point.x, point.y, point.z].forEach((v, i) =>
    assert.ok(Math.abs(result[i]! - 0.282095 * v) < 1e-14));
});

test("tilted visibility matches independent integration up to each clipped horizon", () => {
  for (const n of [-0.65, 0.4]) {
    const steps = 8192;
    let integral = 0;
    for (const h of [Math.max(-1.4, n - Math.PI / 2), Math.min(1.3, n + Math.PI / 2)]) {
      for (let i = 0; i < steps; ++i) {
        const t = h * (i + 0.5) / steps;
        integral += Math.sin(t) * Math.cos(t - n) * h / steps;
      }
    }
    // One magnitude check and one argument reduction per deterministic trig call.
    const abs = Math.abs;
    let visits = 0;
    let actual: number;
    try {
      Math.abs = (x) => { if (x === n) ++visits; return abs(x); };
      actual = AutoMovieGeometryFilmShading.autoMovieSliceVisibility(n, 0.8, -1.4, 1.3);
    } finally {
      Math.abs = abs;
    }
    assert.equal(visits, 4);
    assert.ok(Math.abs(actual - 0.8 * integral) < 1e-8);
  }
});

test("a cube of linear density gives irradiance pi(1 + 2z/3) and the half slice at 0.5", () => {
  const api = AutoMovieGeometryFilmShading;
  const linearCube = (size: number): IAutoMovieProjectIrradianceProbe.IFace[] =>
    CUBE_AXES.map((axes) => {
      const radiance = new Float32Array(size * size * 4);
      for (let j = 0; j < size; ++j)
        for (let i = 0; i < size; ++i) {
          const u = 2 * i / size - 1 + 1 / size;
          const v = 2 * j / size - 1 + 1 / size;
          const x = axes.forward.x + u * axes.right.x + v * axes.up.x;
          const y = axes.forward.y + u * axes.right.y + v * axes.up.y;
          const z = axes.forward.z + u * axes.right.z + v * axes.up.z;
          const length = Math.hypot(x, y, z);
          const value = 1 + z / length;
          const at = 4 * (j * size + i);
          radiance[at] = value;
          radiance[at + 1] = value;
          radiance[at + 2] = value;
          radiance[at + 3] = 1;
        }
      return { ...axes, radiance, backFaces: new Uint8Array(size * size) };
    });
  const errors: number[] = [];
  // Independent error budget, derived before checking the outputs:
  // - Integration: exact cell solid angles with midpoint samples. Axis-permutation
  //   symmetry of the six cube faces gives equal sums for x^2, y^2 and z^2; with
  //   x^2+y^2+z^2=1 and total solid angle 4*pi, each diagonal moment is 4*pi/3.
  //   Reflection symmetry cancels odd linear/cubic terms, so the linear radiance times
  //   band-0..2 basis integrates without truncation error; only accumulation rounding remains.
  //   Absolute rounding budget: at most 96 (size 4) or 384 (size 8) cell terms, each
  //   radiance <= 2 and total absolute SH weight <= sumAbsWeightBound, so sequential
  //   summation error <= 2*cells*EPS*(2*sumAbsWeightBound + expected).
  // - Storage: Float32 radiance samples quantize by at most half an ULP (<= 2^-23 here).
  //   The triangle inequality bounds the sum of absolute SH irradiance weights by
  //   4*pi*(pi*c0^2 + 3*(2pi/3)*c1^2 + 5*(pi/4)*c2^2) using exact basis maxima.
  // - Basis constants: the published decimal constants differ from exact normalized
  //   constants by at most maxRelative; the irradiance weight is bilinear in them.
  const c0: number = Math.sqrt(1 / (4 * Math.PI));
  const c1: number = Math.sqrt(3 / (4 * Math.PI));
  const c2: number = Math.sqrt(15 / (4 * Math.PI));
  const c3: number = Math.sqrt(5 / (16 * Math.PI));
  const c4: number = Math.sqrt(15 / (16 * Math.PI));
  const published: readonly number[] = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274];
  const exactBasis: readonly number[] = [c0, c1, c1, c1, c2, c2, c3, c2, c4];
  const maxRelative: number = Math.max(...published.map((value, i) => Math.abs(value / exactBasis[i]! - 1)));
  const sumAbsWeightBound: number = 4 * Math.PI * (
    Math.PI * c0 * c0 + 3 * (2 * Math.PI / 3) * c1 * c1 + 5 * (Math.PI / 4) * c2 * c2
  );
  const storageError: number = sumAbsWeightBound * 2 ** -23;
  const accumulationError = (cells: number, expected: number): number =>
    2 * cells * Number.EPSILON * (2 * sumAbsWeightBound + expected);
  for (const size of [4, 8]) {
    const probe = api.projectAutoMovieIrradianceProbe({ size, faces: linearCube(size) });
    assert.equal(probe.valid, true);
    const alongZ = api.autoMovieIrradianceOf(probe, { x: 0, y: 0, z: 1 });
    const half = api.autoMovieIrradianceOf(probe, { x: Math.sqrt(3) / 2, y: 0, z: 0.5 });
    const expectedZ: number = Math.PI * (1 + 2 / 3);
    const expectedHalf: number = Math.PI * (1 + 2 * 0.5 / 3);
    const basisErrorZ: number = 2 * maxRelative * expectedZ;
    const basisErrorHalf: number = 2 * maxRelative * expectedHalf;
    const cells: number = 6 * size * size;
    const integrationErrorZ: number = accumulationError(cells, expectedZ);
    const integrationErrorHalf: number = accumulationError(cells, expectedHalf);
    for (const channel of [0, 1, 2]) {
      errors.push(Math.abs(alongZ[channel]! - expectedZ), Math.abs(half[channel]! - expectedHalf));
      assert.ok(
        Math.abs(alongZ[channel]! - expectedZ) <= integrationErrorZ + storageError + basisErrorZ,
        `size ${size} z ${alongZ[channel]} budget ${integrationErrorZ + storageError + basisErrorZ}`,
      );
      assert.ok(
        Math.abs(half[channel]! - expectedHalf) <= integrationErrorHalf + storageError + basisErrorHalf,
        `size ${size} half ${half[channel]} budget ${integrationErrorHalf + storageError + basisErrorHalf}`,
      );
    }
  }
  // Control: a constant cube misses the linear-density irradiance.
  const constant = api.projectAutoMovieIrradianceProbe({ size: 4, faces: uniformCube(4, 1, 1, 1) });
  assert.ok(Math.abs(api.autoMovieIrradianceOf(constant, { x: 0, y: 0, z: 1 })[0]! - Math.PI) <= 1e-2);
  // Own refusal reasons for invalid grids and probe sizes.
  const origin = { x: 0, y: 0, z: 0 };
  assert.throws(() => api.autoMovieIrradianceGrid({ min: origin, max: origin, spacing: 0, layer: 1, revision: "v1" }), /spacing must be positive/);
  assert.throws(() => api.autoMovieIrradianceGrid({ min: { x: 1, y: 0, z: 0 }, max: origin, spacing: 1, layer: 1, revision: "v1" }), /min <= max/);
  for (const size of [0, -1, 1.5, Number.NaN]) {
    assert.throws(() => api.projectAutoMovieIrradianceProbe({ size, faces: uniformCube(1, 1, 1, 1) }), /positive safe integer/);
  }
  // Zero spacing returns black before reading the normal.
  let normalReads: number = 0;
  const unreadNormal = {
    get x(): number { ++normalReads; return 0; },
    get y(): number { ++normalReads; return 0; },
    get z(): number { ++normalReads; return 1; },
  };
  assert.deepEqual(api.sampleAutoMovieIrradianceVolume({
    volume: { min: origin, spacing: 0, counts: { x: 1, y: 1, z: 1 }, probes: [constant] },
    point: origin,
    normal: unreadNormal,
  }), [0, 0, 0]);
  assert.equal(normalReads, 0);
  // A zero normal on a valid volume returns black separately.
  const validVolume = { min: origin, spacing: 1, counts: { x: 1, y: 1, z: 1 }, probes: [constant] };
  assert.deepEqual(api.sampleAutoMovieIrradianceVolume({
    volume: validVolume, point: origin, normal: { x: 0, y: 0, z: 0 },
  }), [0, 0, 0]);
  assert.equal(errors.length, 12);
});

test("directional cube agrees with separate integration and uses one basis buffer", () => {
  const api = AutoMovieGeometryFilmShading;
  const area = (u: number, v: number) => Math.atan2(u * v, Math.hypot(1, u, v));
  for (const size of [4, 8]) {
    const faces = uniformCube(size, 0, 0, 0);
    const expected = new Array<number>(27).fill(0);
    for (const [faceIndex, face] of faces.entries()) {
      const { forward, right, up } = face;
      for (let j = 0; j < size; ++j)
        for (let i = 0; i < size; ++i) {
          const u = 2 * i / size - 1, v = 2 * j / size - 1, step = 2 / size;
          const solid = area(u, v) - area(u + step, v) - area(u, v + step) + area(u + step, v + step);
          const at = (axis: "x" | "y" | "z") =>
            forward[axis] + (u + 1 / size) * right[axis] + (v + 1 / size) * up[axis];
          const length = Math.hypot(at("x"), at("y"), at("z"));
          const basis = api.autoMovieSphericalBasis(at("x") / length, at("y") / length, at("z") / length);
          const rgb = [faceIndex, i, j];
          assert.ok(face.radiance instanceof Float32Array);
          face.radiance.set(rgb, 4 * (j * size + i));
          for (let k = 0; k < 9; ++k)
            for (let c = 0; c < 3; ++c)
              expected[3 * k + c] += rgb[c]! * basis[k]! * solid;
        }
    }
    const array = globalThis.Array;
    let buffers = 0;
    let probe: IAutoMovieIrradianceProbe;
    try {
      globalThis.Array = new Proxy(array, {
        construct(target, args) {
          if (args.length === 1 && args[0] === 9) ++buffers;
          return Reflect.construct(target, args);
        },
      });
      probe = api.projectAutoMovieIrradianceProbe({ size, faces });
    } finally {
      globalThis.Array = array;
    }
    assert.equal(buffers, 1);
    assert.equal(probe.valid, true);
    expected.forEach((value, index) => {
      const lobe = index < 3 ? Math.PI : index < 12 ? 2 * Math.PI / 3 : Math.PI / 4;
      assert.ok(Math.abs(probe.coefficients[index]! - value * lobe) < 1e-12);
    });
  }
});
