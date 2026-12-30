import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPicture,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import { rasterizeHumanSkinTexels } from "../skin-charts/rasterizeHumanSkinTexels";
import { unwrapHumanSkin } from "../skin-charts/unwrapHumanSkin";
import { prepareHumanCompressionWrinkles } from "../skin-relief/prepareHumanCompressionWrinkles";
import { bakeHumanSkinMarks } from "./bakeHumanSkinMarks";
import { bakeHumanSkinRelief } from "./bakeHumanSkinRelief";
import { prepareHumanReliefRows } from "./prepareHumanReliefRows";

type IVector = [number, number, number];

function dot(a: readonly number[], b: readonly number[]): number {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

function blend(a: readonly number[], x: number, b: readonly number[], y: number): IVector {
  return [a[0]! * x + b[0]! * y, a[1]! * x + b[1]! * y, a[2]! * x + b[2]! * y];
}

function unit(a: readonly number[]): IVector {
  const length: number = AutoMovieGeometryMath.hypot(a[0]!, a[1]!, a[2]!);
  return [a[0]! / length, a[1]! / length, a[2]! / length];
}

/** A 90 degree arc of a 50 mm cylinder, 60 mm tall, about the upward axis. */
function arc(): { positions: number[]; normals: number[]; corners: number[] } {
  const positions: number[] = [];
  const normals: number[] = [];
  const corners: number[] = [];
  const columns: number = 25;
  for (let j: number = 0; j < 5; ++j)
    for (let i: number = 0; i < columns; ++i) {
      const angle: number = ((i / (columns - 1)) - 0.5) * (Math.PI / 2);
      positions.push(0.05 * AutoMovieGeometryMath.cos(angle), 0.015 * j, 0.05 * AutoMovieGeometryMath.sin(angle));
      normals.push(AutoMovieGeometryMath.cos(angle), 0, AutoMovieGeometryMath.sin(angle));
    }
  for (let j: number = 0; j < 4; ++j)
    for (let i: number = 0; i < columns - 1; ++i) {
      const a: number = j * columns + i;
      corners.push(a, a + columns, a + columns + 1, a, a + columns + 1, a + 1);
    }
  return { positions, normals, corners };
}

function layout(surface: ReturnType<typeof arc>, size: number, texel: number): IHumanSkinUnwrap {
  return unwrapHumanSkin(
    surface.positions, surface.corners,
    Int32Array.from({ length: surface.positions.length / 3 }, (_: unknown, v: number): number => v),
    new Array<number>(surface.corners.length / 3).fill(1), size, texel,
  );
}

/** Weights of a texel's centre in its triangle, negative outside of it. */
function weigh({ size, indices, uvs }: IHumanSkinUnwrap, triangle: number, x: number, y: number): IVector {
  const [a, b, c]: number[] = [0, 1, 2].map((k: number): number => 2 * indices[3 * triangle + k]!);
  const [px, py]: number[] = [(x + 0.5) / size - uvs[a!]!, (y + 0.5) / size - uvs[a! + 1]!];
  const [ux, uy]: number[] = [uvs[b!]! - uvs[a!]!, uvs[b! + 1]! - uvs[a! + 1]!];
  const [vx, vy]: number[] = [uvs[c!]! - uvs[a!]!, uvs[c! + 1]! - uvs[a! + 1]!];
  const area: number = ux! * vy! - uy! * vx!;
  const second: number = (px! * vy! - py! * vx!) / area;
  const third: number = (ux! * py! - uy! * px!) / area;
  return [1 - second - third, second, third];
}

test("the stored normal shades the surface gradient of the height on slanted skin", (): void => {
  const surface: ReturnType<typeof arc> = arc();
  const texel: number = 0.0004;
  const unwrap: IHumanSkinUnwrap = layout(surface, 256, texel);
  const owners: Int32Array = rasterizeHumanSkinTexels(unwrap);
  const along: IVector = unit([0.2, 0.7, 0.6]);
  const rate: number = (2 * Math.PI) / 0.012;
  const amplitude: number = 0.0004;
  const pixels: Uint8Array = bakeHumanSkinRelief(
    unwrap, prepareHumanReliefRows(unwrap.size), owners, surface.positions, surface.normals,
    new Uint8Array(surface.corners.length / 3).fill(1),
    (point: readonly number[]): number => amplitude * AutoMovieGeometryMath.sin(rate * dot(point, along)),
  );
  let compared: number = 0;
  let steepest: number = 0;
  for (let i: number = 0; i < owners.length; ++i) {
    const t: number = owners[i]!;
    if (t < 0) {
      assert.deepEqual([...pixels.subarray(3 * i, 3 * i + 3)], [128, 128, 255]);
      continue;
    }
    const x: number = i % 256;
    const weights: IVector = weigh(unwrap, t, x, (i - x) / 256);
    if (weights.some((w: number): boolean => w < 0)) continue;
    let point: IVector = [0, 0, 0];
    let normal: IVector = [0, 0, 0];
    for (let k: number = 0; k < 3; ++k) {
      const v: number = 3 * surface.corners[3 * t + k]!;
      point = blend(point, 1, surface.positions.slice(v, v + 3), weights[k]!);
      normal = blend(normal, 1, surface.normals.slice(v, v + 3), weights[k]!);
    }
    normal = unit(normal);
    // Shade the byte normal as Render does: tangents are the surface gradients
    // of the two image coordinates, scaled by the longer one.
    const frame: number = 9 * unwrap.charts.chart[t]!;
    const axes: IVector[] = [0, 3].map((at: number): IVector => {
      const axis: number[] = [...unwrap.charts.frames.slice(frame + at, frame + at + 3)];
      return blend(axis, 1, normal, -dot(axis, normal));
    });
    const longest: number = Math.max(...axes.map((a: IVector): number => AutoMovieGeometryMath.hypot(...a)));
    const byte: number[] = [0, 1, 2].map((c: number): number => pixels[3 * i + c]! / 127.5 - 1);
    const shaded: IVector = unit(blend(
      blend(axes[0]!, byte[0]! / longest, axes[1]!, byte[1]! / longest), 1, normal, byte[2]!,
    ));
    const slope: number = amplitude * rate * AutoMovieGeometryMath.cos(rate * dot(point, along));
    const expected: IVector = unit(blend(
      normal, 1, blend(along, 1, normal, -dot(along, normal)), -slope,
    ));
    // Half a byte in each channel, plus a difference of sines over two texels
    // whose relative error is at most (rate step)^2 / 6, the step stretched by
    // the slant. Texels beside a fold of the flat triangles read the next one.
    assert.ok(dot(shaded, expected) > AutoMovieGeometryMath.cos(0.035), `${i} ${dot(shaded, expected)}`);
    steepest = Math.max(steepest, AutoMovieGeometryMath.acos(Math.min(1, dot(normal, shaded))));
    ++compared;
  }
  assert.ok(compared > 20000, String(compared));
  assert.ok(steepest > 0.15, String(steepest));
});

test.each([128, 256])("compressed skin keeps local relief without printing bands every 4.8 mm at %i texels", (size) => {
  // A flat patch with a single compression direction isolates what survives
  // into the normal image. At 0.3 mm per texel the old pitch spans 16 rows.
  const span: number = size * 0.0003;
  const positions: number[] = [0, 0, 0, span, 0, 0, span, span, 0, 0, span, 0];
  const normals: number[] = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1];
  const unwrap: IHumanSkinUnwrap = {
    size,
    sources: Int32Array.of(0, 1, 2, 3),
    indices: Uint32Array.of(0, 1, 2, 0, 2, 3),
    uvs: Float32Array.of(0, 0, 1, 0, 1, 1, 0, 1),
    charts: {
      chart: Int32Array.of(0, 0),
      frames: Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1),
      count: 1,
    },
    density: Float64Array.of(size / span),
  };
  const owners = rasterizeHumanSkinTexels(unwrap);
  const axis: IVector = [0, 1, 0];
  for (const seed of [23, 42]) {
    let products: number = 0;
    const imul = Math.imul;
    let pixels: Uint8Array;
    try {
      Math.imul = (a, b) => { ++products; return imul(a, b); };
      const wrinkle = prepareHumanCompressionWrinkles(0.11, seed);
      pixels = bakeHumanSkinRelief(
        unwrap, prepareHumanReliefRows(size), owners, positions, normals, Uint8Array.of(1, 1),
        (point, normal) => wrinkle(point, normal, 1, axis),
      );
    } finally {
      Math.imul = imul;
    }
    let first: number = 0;
    let next: number = 0;
    let cross: number = 0;
    for (let i: number = size; i < (size - 17) * size; ++i) {
      const a: number = pixels[3 * i + 1]! - 128;
      const b: number = pixels[3 * (i + 16 * size) + 1]! - 128;
      first += a * a;
      next += b * b;
      cross += a * b;
    }
    // Keep slopes above quantization. A shifted copy must explain less
    // than a quarter of their energy, even across a uniform strain field.
    const correlation: number = cross / Math.sqrt(first * next);
    const rms: number = Math.sqrt(first / (size * (size - 18)));
    const details = JSON.stringify({ size, seed, rms, correlation, products });
    assert.ok(rms > 1 && Math.abs(correlation) < 0.5, details);
    // At most one set of eight corner hashes (five integer products each)
    // per 9.6 mm interval crossed by the scanline, including the first.
    assert.ok(products <= size * (size / 32) * 8 * 5, details);
  }
});

test("a sine of 0.05 mm over 1 mm stands as steep in the image as on the skin", (): void => {
  const positions: number[] = [0, 0, 0, 0, 0.01, 0, 0, 0.01, 0.01, 0, 0, 0.01];
  const normals: number[] = [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0];
  const corners: number[] = [0, 1, 2, 0, 2, 3];
  const unwrap: IHumanSkinUnwrap = layout({ positions, normals, corners }, 512, 0.00002);
  const pixels: Uint8Array = bakeHumanSkinRelief(
    unwrap, prepareHumanReliefRows(unwrap.size), rasterizeHumanSkinTexels(unwrap), positions, normals, Uint8Array.of(1, 1),
    (point: readonly number[]): number => 0.00005 * AutoMovieGeometryMath.sin((2 * Math.PI * point[1]!) / 0.001),
  );
  let steepest: number = 0;
  for (let i: number = 0; i < pixels.length; i += 3) {
    const [x, y, z]: number[] = [0, 1, 2].map((c: number): number => pixels[i + c]! / 127.5 - 1);
    steepest = Math.max(steepest, AutoMovieGeometryMath.hypot(x!, y!) / z!);
  }
  // The steepest slope is 2 pi 0.05 / 1.
  assert.ok(Math.abs(steepest / 0.314 - 1) < 0.02, String(steepest));
});

test.each([
  { spotted: [0.16, 0.12, 0.11], inflamed: [1, 0.24, 0.34] },
  { spotted: [0.6, 0.45, 0.4], inflamed: [0.95, 0.7, 0.75] },
  { spotted: [0.04, 0.03, 0.02], inflamed: [0.8, 0.1, 0.15] },
] as const)("marks multiply bare white by their ratio in linear light: $spotted and $inflamed", ({ spotted, inflamed }): void => {
  const surface: ReturnType<typeof arc> = arc();
  const unwrap: IHumanSkinUnwrap = layout(surface, 128, 0.0008);
  const owners: Int32Array = rasterizeHumanSkinTexels(unwrap);
  const pixels: Uint8Array = bakeHumanSkinMarks(unwrap, owners, {
    sample(triangle: number, _a: number, _b: number, _c: number, out: number[] | Float64Array): void {
      out[0] = triangle === 0 ? 1 : 0;
      out[1] = triangle === 1 ? 0.5 : 0;
      out[2] = triangle === 2 ? 1 : 0;
    },
  }, [
    { ratio: spotted, local: null },
    // On the second triangle the skin is another, whose ratio is written there.
    {
      ratio: [1, 1, 1],
      local: {
        triangles: Uint8Array.from({ length: unwrap.indices.length / 3 }, (_: unknown, t: number): number => Number(t === 1)),
        read(_triangle, _weights, out): void {
          spotted.forEach((value: number, c: number): void => { out[c] = value; });
        },
      },
    },
    { ratio: inflamed, local: null },
  ]);
  function bytes(triangle: number): number[] {
    const at: number = owners.indexOf(triangle);
    assert.ok(at >= 0);
    return [...pixels.subarray(3 * at, 3 * at + 3)];
  }
  function decode(value: readonly number[]): number[] {
    const { r, g, b }: ReturnType<typeof AutoMovieGeometryMath.srgbHexToLinearColor> =
      AutoMovieGeometryMath.srgbHexToLinearColor("#" + value.map((v: number): string => v.toString(16).padStart(2, "0")).join(""));
    return [r, g, b];
  }
  const full: number[] = decode(bytes(0));
  const half: number[] = decode(bytes(1));
  const red: number[] = decode(bytes(2));
  for (let c: number = 0; c < 3; ++c) {
    assert.ok(Math.abs(full[c]! - spotted[c]!) < 0.006, `pigment ${c}`);
    assert.ok(Math.abs(half[c]! - (1 + spotted[c]!) / 2) < 0.006, `half ${c}`);
    assert.ok(Math.abs(red[c]! - inflamed[c]!) < 0.006, `red ${c}`);
  }
  assert.deepEqual(bytes(3), [255, 255, 255]);
  assert.deepEqual([...pixels.subarray(0, 3)], [255, 255, 255]);
});

test("3-row relief ring buffers match full-image RGB/PNG bytes across widths 1..4 and 32, chart boundaries, inactive neighbors, gutters and wraparound, and cap scratch to <= 6 * size floats", (): void => {
  const positions: number[] = [
    // Chart 0 quad (triangles 0 active, 1 inactive)
    0, 0, 0, 0.01, 0, 0, 0.01, 0.01, 0.002, 0, 0.01, 0.002,
    // Chart 1 quad (triangles 2 active, 3 active)
    0.02, 0, 0, 0.03, 0, 0.003, 0.03, 0.01, 0.003, 0.02, 0.01, 0,
  ];
  const normals: number[] = [
    0, -0.19611613513818404, 0.9805806756909202,
    0, -0.19611613513818404, 0.9805806756909202,
    0, -0.19611613513818404, 0.9805806756909202,
    0, -0.19611613513818404, 0.9805806756909202,
    -0.2873478855663454, 0, 0.9578262852211513,
    -0.2873478855663454, 0, 0.9578262852211513,
    -0.2873478855663454, 0, 0.9578262852211513,
    -0.2873478855663454, 0, 0.9578262852211513,
  ];
  const baseUnwrap: Omit<IHumanSkinUnwrap, "size"> = {
    sources: Int32Array.of(0, 1, 2, 3, 4, 5, 6, 7),
    indices: Uint32Array.of(0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7),
    uvs: Float32Array.of(
      0, 0, 0.5, 0, 0.5, 1, 0, 1,
      0.5, 0, 1, 0, 1, 1, 0.5, 1,
    ),
    charts: {
      chart: Int32Array.of(0, 0, 1, 1),
      frames: Float64Array.of(
        1, 0, 0, 0, 1, 0, 0, 0, 1,
        1, 0, 0, 0, 1, 0, 0, 0, 1,
      ),
      count: 2,
    },
    density: Float64Array.of(120, 95),
  };
  const active: Uint8Array = Uint8Array.of(1, 0, 1, 1);
  // Combines smooth wave, sharp crease, and raised mark bump without host transcendentals.
  const evalHeight = (
    point: readonly number[],
    normal: readonly number[],
    triangle: number,
    weights: readonly [number, number, number],
  ): number => {
    const crease: number = -0.00018 * AutoMovieGeometryMath.exp(-Math.abs(point[1]! - 0.005) * 900);
    const mark: number = AutoMovieGeometryMath.hypot(point[0]! - 0.025, point[1]! - 0.005) < 0.002 ? 0.00012 : 0;
    return (
      0.00015 * AutoMovieGeometryMath.sin(400 * point[0]! + 650 * point[1]! + triangle) +
      0.00004 * (weights[0] * normal[2]! - weights[1]) +
      crease +
      mark
    );
  };

  /** Full-image 2-pass reference matching the pre-ring implementation. */
  function referenceFullImageBake(
    unwrap: IHumanSkinUnwrap,
    owners: Int32Array,
    refPositions: ArrayLike<number>,
    refNormals: ArrayLike<number>,
    refActive: Uint8Array,
    refHeight: typeof evalHeight,
  ): { readonly pixels: Uint8Array; readonly order: number[] } {
    const { size } = unwrap;
    const refOrder: number[] = [];
    const refHeights: Float32Array = new Float32Array(owners.length);
    const refGradients: Float32Array = new Float32Array(owners.length);
    for (let y: number = 0, i: number = 0; y < size; ++y) {
      const vTex: number = (y + 0.5) / size;
      for (let x: number = 0; x < size; ++x, ++i) {
        const t: number = owners[i]!;
        if (t < 0 || refActive[t] === 0) continue;
        const tri: number = 3 * t;
        const [c0, c1, c2] = [unwrap.indices[tri]!, unwrap.indices[tri + 1]!, unwrap.indices[tri + 2]!];
        const [a, b, c] = [2 * c0, 2 * c1, 2 * c2];
        const [u0, v0] = [unwrap.uvs[a]!, unwrap.uvs[a + 1]!];
        const [ux, uy, vx, vy] = [unwrap.uvs[b]! - u0, unwrap.uvs[b + 1]! - v0, unwrap.uvs[c]! - u0, unwrap.uvs[c + 1]! - v0];
        const area: number = ux * vy - uy * vx;
        const [px, py] = [(x + 0.5) / size - u0, vTex - v0];
        const w1: number = (px * vy - py * vx) / area;
        const w2: number = (ux * py - uy * px) / area;
        const w0: number = 1 - w1 - w2;
        const [s0, s1, s2] = [3 * unwrap.sources[c0]!, 3 * unwrap.sources[c1]!, 3 * unwrap.sources[c2]!];
        const point: [number, number, number] = [
          w0 * refPositions[s0]! + w1 * refPositions[s1]! + w2 * refPositions[s2]!,
          w0 * refPositions[s0 + 1]! + w1 * refPositions[s1 + 1]! + w2 * refPositions[s2 + 1]!,
          w0 * refPositions[s0 + 2]! + w1 * refPositions[s1 + 2]! + w2 * refPositions[s2 + 2]!,
        ];
        const [m0, m1, m2] = [w0 > 0 ? w0 : 0, w1 > 0 ? w1 : 0, w2 > 0 ? w2 : 0];
        const nxRaw: number = m0 * refNormals[s0]! + m1 * refNormals[s1]! + m2 * refNormals[s2]!;
        const nyRaw: number = m0 * refNormals[s0 + 1]! + m1 * refNormals[s1 + 1]! + m2 * refNormals[s2 + 1]!;
        const nzRaw: number = m0 * refNormals[s0 + 2]! + m1 * refNormals[s1 + 2]! + m2 * refNormals[s2 + 2]!;
        const nLen: number = Math.sqrt(nxRaw * nxRaw + nyRaw * nyRaw + nzRaw * nzRaw);
        const normal: [number, number, number] = [nxRaw / nLen, nyRaw / nLen, nzRaw / nLen];
        refOrder.push(t, point[0], point[1]);
        refHeights[i] = refHeight(point, normal, t, [w0, w1, w2]);
        const chartBase: number = 9 * unwrap.charts.chart[t]!;
        const dot0: number = normal[0] * unwrap.charts.frames[chartBase]! + normal[1] * unwrap.charts.frames[chartBase + 1]! + normal[2] * unwrap.charts.frames[chartBase + 2]!;
        const dot1: number = normal[0] * unwrap.charts.frames[chartBase + 3]! + normal[1] * unwrap.charts.frames[chartBase + 4]! + normal[2] * unwrap.charts.frames[chartBase + 5]!;
        refGradients[i] = Math.sqrt(1 - Math.min(1, dot0 * dot0, dot1 * dot1));
      }
    }
    const refPixels: Uint8Array = new Uint8Array(3 * owners.length);
    for (let i: number = 0, p: number = 0; i < owners.length; ++i, p += 3) {
      refPixels[p] = 128;
      refPixels[p + 1] = 128;
      refPixels[p + 2] = 255;
    }
    for (let y: number = 0, i: number = 0; y < size; ++y) {
      for (let x: number = 0; x < size; ++x, ++i) {
        const t: number = owners[i]!;
        if (t < 0 || refActive[t] === 0) continue;
        const chart: number = unwrap.charts.chart[t]!;
        const chartDensity: number = unwrap.density[chart]!;
        const oL: number = x > 0 ? owners[i - 1]! : -1;
        const aX: number = oL >= 0 && unwrap.charts.chart[oL] === chart ? i - 1 : i;
        const oR: number = x + 1 < size ? owners[i + 1]! : -1;
        const bX: number = oR >= 0 && unwrap.charts.chart[oR] === chart ? i + 1 : i;
        const along: number = aX === bX ? 0 : ((refHeights[bX]! - refHeights[aX]!) * chartDensity) / (bX - aX);
        const oU: number = y > 0 ? owners[i - size]! : -1;
        const aY: number = oU >= 0 && unwrap.charts.chart[oU] === chart ? i - size : i;
        const oD: number = y + 1 < size ? owners[i + size]! : -1;
        const bY: number = oD >= 0 && unwrap.charts.chart[oD] === chart ? i + size : i;
        const down: number = aY === bY ? 0 : ((refHeights[bY]! - refHeights[aY]!) * chartDensity * size) / (bY - aY);
        if (along === 0 && down === 0) continue;
        const gradient: number = refGradients[i]!;
        const nx: number = -along * gradient;
        const ny: number = -down * gradient;
        const length: number = Math.sqrt(nx * nx + ny * ny + 1);
        const p: number = 3 * i;
        refPixels[p] = Math.round((nx / length + 1) * 127.5);
        refPixels[p + 1] = Math.round((ny / length + 1) * 127.5);
        refPixels[p + 2] = Math.round((1 / length + 1) * 127.5);
      }
    }
    return { pixels: refPixels, order: refOrder };
  }

  for (const size of [1, 2, 3, 4, 6, 32] as const) {
    const unwrap: IHumanSkinUnwrap = { ...baseUnwrap, size };
    const owners: Int32Array = new Int32Array(size * size).fill(-1);
    let activeTexels: number = 0;
    for (let y: number = 0; y < size; ++y) {
      for (let x: number = 0; x < size; ++x) {
        const i: number = y * size + x;
        // Interior empty gutter on wrapped slot y === 3 (reuses row 0's ring slot) and midpoint.
        if (size >= 4 && ((y === 3 && x === 0) || (y === Math.floor(size / 2) && x === Math.floor(size / 2) - 1)))
          continue;
        const half: number = Math.max(1, Math.floor(size / 2));
        if (x < half) {
          // Place inactive same-chart triangle 1 on wrapped row y === 3 (slot 0, reused from active row 0)
          // and every y % 4 === 2 so active neighbors in rows 2, 3, and 4 border wrapped inactive slots.
          owners[i] = size >= 4 && ((y === 3 && x === Math.min(1, half - 1)) || (y % 4 === 2 && x === half - 1)) ? 1 : 0;
        } else {
          owners[i] = y < half ? 2 : 3; // Chart 1 borders chart 0 along x = half - 1 | half
        }
        const t: number = owners[i]!;
        if (t >= 0 && active[t] === 1) ++activeTexels;
      }
    }

    const rows = prepareHumanReliefRows(size);
    assert.equal(rows.heights.buffer, rows.gradients.buffer);
    const allocatedFloats: number = rows.heights.buffer.byteLength / Float32Array.BYTES_PER_ELEMENT;
    const actualOrder: number[] = [];
    let actualCalls: number = 0;
    const actualPixels: Uint8Array = bakeHumanSkinRelief(
      unwrap, rows, owners, positions, normals, active,
      (point, normal, triangle, weights) => {
        ++actualCalls;
        actualOrder.push(triangle, point[0]!, point[1]!);
        return evalHeight(point, normal, triangle, weights);
      },
    );
    assert.equal(actualCalls, activeTexels, `size=${size} callback count`);
    assert.ok(allocatedFloats <= 6 * size, `size=${size} floats=${allocatedFloats}`);

    const { pixels: refPixels, order: refOrder } = referenceFullImageBake(
      unwrap,
      owners,
      positions,
      normals,
      active,
      evalHeight,
    );

    // Every inactive or empty texel (including wrapped ring rows y >= 3) must remain exact flat [128, 128, 255].
    for (let i: number = 0; i < owners.length; ++i) {
      const t: number = owners[i]!;
      if (t < 0 || active[t] === 0) {
        assert.deepEqual(
          [actualPixels[3 * i], actualPixels[3 * i + 1], actualPixels[3 * i + 2]],
          [128, 128, 255],
          `size=${size} inactive/empty texel ${i} residue`,
        );
      }
    }

    assert.deepEqual(actualOrder, refOrder, `size=${size} callback order`);
    assert.deepEqual(actualPixels, refPixels, `size=${size} RGB parity`);
    const actualPng: string = AutoMovieGeometryPicture.encodeAutoMoviePng({
      width: size,
      height: size,
      channels: 3,
      pixels: actualPixels,
    });
    const refPng: string = AutoMovieGeometryPicture.encodeAutoMoviePng({
      width: size,
      height: size,
      channels: 3,
      pixels: refPixels,
    });
    assert.equal(actualPng, refPng, `size=${size} PNG parity`);
  }

  // Full slanted curved-mesh reference parity via real unwrap + rasterizer with mixed active/inactive triangles.
  const curved: ReturnType<typeof arc> = arc();
  const curvedUnwrap: IHumanSkinUnwrap = layout(curved, 64, 0.0016);
  const curvedOwners: Int32Array = rasterizeHumanSkinTexels(curvedUnwrap);
  const curvedActive: Uint8Array = Uint8Array.from(
    { length: curved.corners.length / 3 },
    (_: unknown, t: number): number => (t % 7 === 0 ? 0 : 1),
  );
  const curvedActual: Uint8Array = bakeHumanSkinRelief(
    curvedUnwrap, prepareHumanReliefRows(curvedUnwrap.size),
    curvedOwners,
    curved.positions,
    curved.normals,
    curvedActive,
    evalHeight,
  );
  const curvedRef: Uint8Array = referenceFullImageBake(
    curvedUnwrap,
    curvedOwners,
    curved.positions,
    curved.normals,
    curvedActive,
    evalHeight,
  ).pixels;
  assert.deepEqual(curvedActual, curvedRef, "curved multi-chart RGB parity");
  assert.equal(
    AutoMovieGeometryPicture.encodeAutoMoviePng({
      width: 64,
      height: 64,
      channels: 3,
      pixels: curvedActual,
    }),
    AutoMovieGeometryPicture.encodeAutoMoviePng({
      width: 64,
      height: 64,
      channels: 3,
      pixels: curvedRef,
    }),
    "curved multi-chart PNG parity",
  );
  for (let i: number = 0; i < curvedOwners.length; ++i) {
    const t: number = curvedOwners[i]!;
    if (t < 0 || curvedActive[t] === 0) {
      assert.deepEqual(
        [curvedActual[3 * i], curvedActual[3 * i + 1], curvedActual[3 * i + 2]],
        [128, 128, 255],
        `curved inactive texel ${i} residue`,
      );
    }
  }

  // Deterministic scratch-buffer byte-size assertion at 4096 width (<= 98,304 B).
  const width4096: number = 4096;
  const emptyOwners: Int32Array = new Int32Array(width4096 * width4096).fill(-1);
  const rows = prepareHumanReliefRows(width4096);
  rows.heights.fill(1);
  rows.gradients.fill(1);
  bakeHumanSkinRelief(
    { ...baseUnwrap, size: width4096 }, rows, emptyOwners, positions, normals, active, () => 0,
  );
  assert.ok(rows.heights.every((height) => height === 0));
  assert.ok(rows.gradients.every((gradient) => gradient === 0));
  assert.equal(rows.heights.buffer, rows.gradients.buffer);
  const scratchBytes: number = rows.heights.buffer.byteLength;
  assert.ok(scratchBytes > 0 && scratchBytes <= 98_304, `scratchBytes=${scratchBytes}`);
});
