import { humanHairOpacityByte } from "./humanHairOpacityByte";
import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import { HUMAN_HAIR_BRIGHTEST } from "../hair-material/HUMAN_HAIR_BRIGHTEST";
import { chartHumanHairCover } from "./chartHumanHairCover";
import { colourHumanHair } from "./colourHumanHair";
import { dyeHumanHair } from "./dyeHumanHair";
import { toneHumanHair } from "./toneHumanHair";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairStrands } from "./IHumanHairStrands";
import { shadeHumanHair } from "./shadeHumanHair";

test("hair shading visits each station once per bounds, density and light pass", (): void => {
  for (const points of [8, 16]) {
    const count: number = 2;
    const line: Float64Array = Float64Array.from({ length: 3 * points * count }, (_, i) =>
      i % 3 === 0 ? 0.1 : i % 3 === 1 ? Math.floor(i / 3) * 0.002 : 0);
    line.fill(0.02, 3 * points);
    const radii: Float32Array = new Float32Array(points * count).fill(0.0001, 0, points);
    const cut: IHumanHairStrands = {
      points, count, positions: line, radii, tones: new Float32Array(count), keys: Uint32Array.of(3, 5),
    };
    let reads: number = 0;
    const positions: Float64Array = new Proxy(line, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const light = shadeHumanHair({ ...cut, positions }, [0, 0, 0]);
    assert.ok(reads <= 3 * line.length);
    const other = shadeHumanHair(cut, [0, 0, 0]);
    assert.deepEqual(light.sky, other.sky);
    assert.deepEqual(light.tilts, other.tilts);
    assert.deepEqual(light.reach.bounds, other.reach.bounds);
    for (let i: number = 0; i < points * count; ++i) {
      const x: number = line[3 * i]!;
      const y: number = line[3 * i + 1]!;
      const z: number = line[3 * i + 2]!;
      assert.equal(light.sky[i], Math.fround(other.open(x, y, z)));
      assert.equal(light.reach([x, y, z], [0, 1, 0]), other.reach([x, y, z], [0, 1, 0]));
    }
  }
});

/** Hairs along each side of the block. */
const SIDE: number = 160;

/** Distance between two hairs, half a cell of the grid, metres. */
const STEP: number = 0.0025;

/** An even block of straight hairs, 0.4 m wide, whose widths repeat `radii`. */
function block(radii: readonly number[]): IHumanHairStrands {
  const count: number = SIDE * SIDE;
  const positions: Float64Array = new Float64Array(6 * count);
  for (let i: number = 0; i < count; ++i) {
    const x: number = STEP * (i % SIDE);
    const y: number = STEP * Math.floor(i / SIDE);
    positions.set([x, y, 0, x, y, 0.4], 6 * i);
  }
  return {
    count,
    points: 2,
    positions,
    radii: Float32Array.from({ length: 2 * count }, (_: unknown, i: number): number =>
      radii[Math.floor(i / 2) % radii.length]!),
    tones: new Float32Array(count),
    keys: Uint32Array.from({ length: count }, (_: unknown, i: number): number => i),
  };
}

test("skin inside even hair takes the light of the source's depth, however wide the hairs are drawn", (): void => {
  // Every hair shadows 55 micrometres at 20,000 hairs, so a 5 mm cell holds this depth.
  const mass: number = 0.005 * 0.000055 * 20_000 / (SIDE * SIDE) / (STEP * STEP);
  // The four samples weigh 1.7, 1.46, 2.4 and 2.75 and all lie inside the block,
  // as do the last three of them to every side.
  const light: number = 0.4 * AutoMovieGeometryMath.exp(-2.9 * mass * (1.46 + 2.4 + 2.75)) +
    0.6 * AutoMovieGeometryMath.exp(-2.9 * mass * (1.7 + 1.46 + 2.4 + 2.75));
  for (const radii of [[0.00003], [0.0002], [0.0001, 0.0003, 0.0002]]) {
    const { reach }: ReturnType<typeof shadeHumanHair> = shadeHumanHair(block(radii), [0.2, 0.2, 0.2]);
    for (const normal of [[0, 1, 0], [1, 0, 0]] as const)
      assert.ok(Math.abs(reach([0.2, 0.2, 0.2], [...normal]) - light) < 0.01);
    // Skin off the block keeps its light.
    assert.equal(reach([0.2, 0.6, 0.2], [0, 1, 0]), 1);
  }
});

test("skin beside the hair keeps the light that comes from its open side", (): void => {
  const { reach }: ReturnType<typeof shadeHumanHair> = shadeHumanHair(block([0.00003]), [0.2, 0.2, 0.2]);
  const deep: number = reach([0.2, 0.2, 0.2], [0, 1, 0]);
  // The wall of the block, seen along it: hair over the skin, none to one side.
  const edge: number = reach([0.003, 0.2, 0.2], [0, 1, 0]);
  const mass: number = 0.005 * 0.000055 * 20_000 / (SIDE * SIDE) / (STEP * STEP);
  // The light from the side comes in whole, less what the border's own cells hold.
  const side: number = 0.4 * (1 - AutoMovieGeometryMath.exp(-2.9 * mass * (1.46 + 2.4 + 2.75)));
  assert.ok(edge - deep > 0.7 * side && edge < 1, `${edge} over ${deep}, ${side}`);
});

test("Share per lock dye draws and bound coverage rounding at byte transitions", (): void => {
  for (const count of [8, 16]) {
    const cap: number = AutoMovieGeometryMath.log(255);
    for (const depth of [0, 1e-12, cap - 1e-12, cap, cap + 1e-12, 1e3,
      ...Array.from({ length: count }, (_, i) => i / count * cap)]) {
      const cover: number = Math.min(254 / 255, 1 - AutoMovieGeometryMath.exp(-depth));
      const thinned: number = AutoMovieGeometryMath.exp(
        -2 * ((1 - AutoMovieGeometryMath.pow(1 - cover, 0.55 + 0.83)) / 0.62));
      const opacity: number = 0.62 * (1 - thinned) / (1 + thinned);
      for (const grain of [-1.155, -0.5, 0, 0.5, 1.155]) {
        const shown: number = opacity * 0.9 * 0.8 * 0.7;
        assert.equal(humanHairOpacityByte(depth, 0.9, 0.8, 0.7, grain),
          Math.round(255 * Math.max(0, shown + 0.71 * shown * (1 - shown) * grain)));
      }
      for (let i: number = 0; i + 0.5 <= 255 * opacity; ++i)
        for (const delta of [-1e-12, 0, 1e-12]) {
          const fade: number = (i + 0.5 + delta) / (255 * opacity);
          assert.equal(humanHairOpacityByte(depth, fade, 1, 1, 0), Math.round(255 * (opacity * fade)));
        }
    }
    const points: number = 9;
    const sky = new Float32Array(points * count).fill(0.5);
    const tones = new Float32Array(count).fill(1);
    const blend: IHumanHairBlend = { pigment: [0.2, 0.3, 0.4], white: [1, 1, 1], share: 0.4, dye: null };
    const blends: (IHumanHairBlend | null)[] = [blend, null, {
      ...blend, dye: { colour: [0.4, 0.1, 0.9], strength: 0.7, from: 0.5, to: 0.9 },
    }];
    for (const color of blends) {
      let reads: number = 0;
      const keys = new Proxy(Uint32Array.from({ length: count }, (_, i) => i), {
        get(target, key) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, target);
        },
      });
      const actual = colourHumanHair({ points, count, tones, keys }, sky, color);
      const expected: number[] = [];
      for (let i: number = 0; i < count; ++i)
        for (let k: number = 0; k < points; ++k) {
          const along: number = k / (points - 1);
          const light: number = toneHumanHair(along) * (0.67 + 0.47 * 0.5) / HUMAN_HAIR_BRIGHTEST;
          for (const value of dyeHumanHair(i, color, along)) expected.push(light * value);
        }
      assert.deepEqual(actual, Float32Array.from(expected));
      assert.equal(reads, color === null ? 0 : count);
    }
    let angles: number = 0;
    const chart = chartHumanHairCover(new Proxy<[number, number, number]>([0, 0, 0], {
      get(target, key) {
        if (key === "1") ++angles;
        return Reflect.get(target, key);
      },
    }));
    const line = Float64Array.of(0, 0.1, 0, count * 0.001, 0.1, 0);
    const cells: number[] = [];
    chart.walk(line, 2, 0, (cell) => { cells.push(cell); });
    assert.equal(angles, count);
    assert.deepEqual(cells, Array.from({ length: count }, (_, i) =>
      chart.locate((i + 0.5) / count * line[3]!, 0.1, 0)));
  }
});
