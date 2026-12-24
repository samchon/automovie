import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import { rasterizeHumanSkinTexels } from "../skin-charts/rasterizeHumanSkinTexels";
import { unwrapHumanSkin } from "../skin-charts/unwrapHumanSkin";
import { HUMAN_SKIN_MARK_COLOR } from "./HUMAN_SKIN_MARK_COLOR";
import { bakeHumanSkinMarks } from "./bakeHumanSkinMarks";
import { bakeHumanSkinRelief } from "./bakeHumanSkinRelief";

type IVector = [number, number, number];

function dot(a: readonly number[], b: readonly number[]): number {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

function blend(a: readonly number[], x: number, b: readonly number[], y: number): IVector {
  return [a[0]! * x + b[0]! * y, a[1]! * x + b[1]! * y, a[2]! * x + b[2]! * y];
}

function unit(a: readonly number[]): IVector {
  const length: number = Math.hypot(a[0]!, a[1]!, a[2]!);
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
      positions.push(0.05 * Math.cos(angle), 0.015 * j, 0.05 * Math.sin(angle));
      normals.push(Math.cos(angle), 0, Math.sin(angle));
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
    unwrap, owners, surface.positions, surface.normals,
    new Uint8Array(surface.corners.length / 3).fill(1),
    (point: readonly number[]): number => amplitude * Math.sin(rate * dot(point, along)),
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
    const longest: number = Math.max(...axes.map((a: IVector): number => Math.hypot(...a)));
    const byte: number[] = [0, 1, 2].map((c: number): number => pixels[3 * i + c]! / 127.5 - 1);
    const shaded: IVector = unit(blend(
      blend(axes[0]!, byte[0]! / longest, axes[1]!, byte[1]! / longest), 1, normal, byte[2]!,
    ));
    const slope: number = amplitude * rate * Math.cos(rate * dot(point, along));
    const expected: IVector = unit(blend(
      normal, 1, blend(along, 1, normal, -dot(along, normal)), -slope,
    ));
    // Half a byte in each channel, plus a difference of sines over two texels
    // whose relative error is at most (rate step)^2 / 6, the step stretched by
    // the slant. Texels beside a fold of the flat triangles read the next one.
    assert.ok(dot(shaded, expected) > Math.cos(0.035), `${i} ${dot(shaded, expected)}`);
    steepest = Math.max(steepest, Math.acos(Math.min(1, dot(normal, shaded))));
    ++compared;
  }
  assert.ok(compared > 20000, String(compared));
  assert.ok(steepest > 0.15, String(steepest));
});

test("a sine of 0.05 mm over 1 mm stands as steep in the image as on the skin", (): void => {
  const positions: number[] = [0, 0, 0, 0, 0.01, 0, 0, 0.01, 0.01, 0, 0, 0.01];
  const normals: number[] = [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0];
  const corners: number[] = [0, 1, 2, 0, 2, 3];
  const unwrap: IHumanSkinUnwrap = layout({ positions, normals, corners }, 512, 0.00002);
  const pixels: Uint8Array = bakeHumanSkinRelief(
    unwrap, rasterizeHumanSkinTexels(unwrap), positions, normals, Uint8Array.of(1, 1),
    (point: readonly number[]): number => 0.00005 * Math.sin((2 * Math.PI * point[1]!) / 0.001),
  );
  let steepest: number = 0;
  for (let i: number = 0; i < pixels.length; i += 3) {
    const [x, y, z]: number[] = [0, 1, 2].map((c: number): number => pixels[i + c]! / 127.5 - 1);
    steepest = Math.max(steepest, Math.hypot(x!, y!) / z!);
  }
  // The steepest slope is 2 pi 0.05 / 1.
  assert.ok(Math.abs(steepest / 0.314 - 1) < 0.02, String(steepest));
});

test("marks multiply bare white by their ratio in linear light", (): void => {
  const surface: ReturnType<typeof arc> = arc();
  const unwrap: IHumanSkinUnwrap = layout(surface, 128, 0.0008);
  const owners: Int32Array = rasterizeHumanSkinTexels(unwrap);
  // The spot below over the skin below, in linear light.
  const spotted: readonly [number, number, number] = [0.1588, 0.1183, 0.1109];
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
    { ratio: HUMAN_SKIN_MARK_COLOR.inflamed, local: null },
  ]);
  function bytes(triangle: number): number[] {
    const at: number = owners.indexOf(triangle);
    assert.ok(at >= 0);
    return [...pixels.subarray(3 * at, 3 * at + 3)];
  }
  function linear(hex: string): number[] {
    const color: ReturnType<typeof AutoMovieGeometryMath.srgbHexToLinearColor> =
      AutoMovieGeometryMath.srgbHexToLinearColor(hex);
    return [color.r, color.g, color.b];
  }
  function decode(value: readonly number[]): number[] {
    return linear("#" + value.map((v: number): string => v.toString(16).padStart(2, "0")).join(""));
  }
  // UMA's colours at eight bits: skin, spot and redness.
  const skin: number[] = linear("#944f38");
  const spot: number[] = linear("#3d180e");
  const red: number[] = linear("#b83029");
  const full: number[] = decode(bytes(0));
  const half: number[] = decode(bytes(1));
  const inflamed: number[] = decode(bytes(2));
  for (let c: number = 0; c < 3; ++c) {
    assert.ok(Math.abs(full[c]! - spot[c]! / skin[c]!) < 0.006, `pigment ${c}`);
    assert.ok(Math.abs(half[c]! - (1 + full[c]!) / 2) < 0.006, `half ${c}`);
    assert.ok(Math.abs(inflamed[c]! - (red[c]! / skin[c]!) / (red[0]! / skin[0]!)) < 0.006, `red ${c}`);
  }
  assert.deepEqual(bytes(3), [255, 255, 255]);
  assert.deepEqual([...pixels.subarray(0, 3)], [255, 255, 255]);
});
