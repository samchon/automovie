import type { AutoMovieVector3Tuple, IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairAtlas } from "./IHumanHairAtlas";
import type { IHumanHairCard } from "./IHumanHairCard";
import type { IHumanHairCover } from "./IHumanHairCover";
import type { IHumanHairLocks } from "./IHumanHairLocks";
import type { IHumanHairRandom } from "./IHumanHairRandom";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanHairTile } from "./IHumanHairTile";
import { bakeHumanHairAtlas } from "./bakeHumanHairAtlas";
import { colourHumanHair } from "./colourHumanHair";
import { coverHumanHair } from "./coverHumanHair";
import { createHumanHairRandom } from "./createHumanHairRandom";
import { packHumanHairTiles } from "./packHumanHairTiles";

const CENTRE: AutoMovieVector3Tuple = [0, 1.6, 0];
const POINTS: number = 12;

/** Hairs that hang around a head of ten centimetres, half of them on each side. */
function hang(count: number): IHumanHairStrands & { readonly locks: IHumanHairLocks } {
  const random: IHumanHairRandom = createHumanHairRandom(7);
  const positions: Float64Array = new Float64Array(3 * POINTS * count);
  for (let i: number = 0; i < count; ++i) {
    const side: number = i % 2 === 0 ? 1 : -1;
    const angle: number = side * (0.3 + 2.4 * i / count);
    const depth: number = 0.11 + 0.002 * (i % 7) / 7;
    for (let k: number = 0; k < POINTS; ++k) {
      const at: number = 3 * (POINTS * i + k);
      positions[at] = depth * Math.cos(angle);
      positions[at + 1] = 1.65 - 0.2 * k / (POINTS - 1);
      positions[at + 2] = depth * Math.sin(angle);
    }
  }
  return {
    count, points: POINTS, positions,
    radii: new Float32Array(POINTS * count).fill(0.0001),
    tones: new Float32Array(count).fill(1),
    keys: Uint32Array.from({ length: count }, (): number => {
      random.next();
      return random.key();
    }),
    locks: {
      of: Uint32Array.from({ length: count }, (_: unknown, i: number): number => Math.floor(i / 40)),
      sides: Int8Array.from({ length: count }, (_: unknown, i: number): number => i % 2 === 0 ? 1 : -1),
      singles: Uint8Array.from({ length: count }, (_: unknown, i: number): number => i % 10 === 0 ? 1 : 0),
      tied: new Uint8Array(count),
      edges: new Float64Array(count).fill(0.05),
      side: ([, , z]: AutoMovieVector3Tuple): number => z > 0 ? 1 : -1,
    },
  };
}

function light(strands: IHumanHairStrands): Pick<IHumanHairShade, "sky" | "tilts"> {
  return {
    sky: new Float32Array(strands.count * strands.points).fill(1),
    tilts: new Float32Array(3 * strands.count * strands.points),
  };
}

function order(count: number): number[] {
  return Array.from({ length: count }, (_: unknown, i: number): number => i);
}

/** A flat upright strip of 20 cm that shows hairs side by side. */
function lay(members: readonly number[], width: number): IHumanHairCard {
  const stations: number[] = order(POINTS).map((k: number): number => k / (POINTS - 1));
  return {
    group: { members, leader: members[0]! }, columns: 2, rows: [0, POINTS - 1], length: 0.2, width,
    rails: Float64Array.from(stations.flatMap((t: number): number[] =>
      [-width / 2, -0.2 * t, 0.1, width / 2, -0.2 * t, 0.1])),
    along: Float64Array.from(stations),
    paths: Float64Array.from(members.flatMap((_: number, m: number): number[] =>
      stations.flatMap((t: number): number[] => [1.8 * (m + 0.5) / members.length - 0.9, t, 0]))),
  };
}

test("pictures share one texel size and never meet", (): void => {
  const strips: { width: number; length: number }[] = Array.from({ length: 40 }, (_: unknown, i: number) =>
    ({ width: 0.005 + 0.0004 * i, length: 0.1 + 0.02 * (i % 5) }));
  const tiles: IHumanHairTile[] = packHumanHairTiles(strips, 512, 2);
  const used: Uint8Array = new Uint8Array(512 * 512);
  for (const { x, y, width, height } of tiles)
    for (let row: number = y - 2; row < y + height + 2; ++row)
      for (let column: number = x - 2; column < x + width + 2; ++column) {
        assert.ok(row >= 0 && row < 512 && column >= 0 && column < 512);
        assert.equal(used[512 * row + column]!++, 0);
      }
  // Whole texels leave each width at most one short of the common scale.
  const scale: number = Math.max(...tiles.map(({ width }: IHumanHairTile, i: number): number => width / strips[i]!.width));
  tiles.forEach(({ width }: IHumanHairTile, i: number): void =>
    assert.ok(Math.abs(width - scale * strips[i]!.width) <= 1 + 1e-9));
  assert.throws((): unknown => packHumanHairTiles(strips, 16, 2), RangeError);
});

test("a picture covers what its hairs cover, whatever the size of a texel", (): void => {
  const strands: ReturnType<typeof hang> = hang(2);
  const colours: Float32Array = new Float32Array(6 * POINTS).fill(0.5);
  const sky: Float32Array = new Float32Array(2 * POINTS).fill(1);
  const card: IHumanHairCard = lay([0], 0.001);
  // One upright hair of 67 micrometres, which is drawn as a single thin one.
  const radii: Float32Array = new Float32Array(2 * POINTS).fill(0.0000335);
  for (const size of [64, 256]) {
    const { tiles, shade, flow }: IHumanHairAtlas = bakeHumanHairAtlas({ ...strands, radii }, colours, sky, [card], size);
    const { x, y, width, height }: IHumanHairTile = tiles[0]!;
    let cover: number = 0;
    for (let row: number = y; row < y + height; ++row)
      for (let column: number = x; column < x + width; ++column) {
        const at: number = 4 * (size * row + column);
        cover += shade[at + 3]! / 255 / width / height;
        if (shade[at + 3]! < 128) continue;
        // Across an upright hair runs along the row, and nothing lies over it.
        assert.ok(flow[at]! >= 254 && Math.abs(flow[at + 1]! - 127.5) <= 1);
        assert.equal(flow[at + 3], 255);
      }
    // Coverage is rounded to a byte in each texel.
    assert.ok(Math.abs(cover - 0.000067 / card.width) < 0.5 / 255, `${cover} at ${size}`);
  }
});

test("a cut keeps as many texels as its hairs cover", (): void => {
  const strands: ReturnType<typeof hang> = hang(300);
  const { sky }: ReturnType<typeof light> = light(strands);
  const cards: IHumanHairCard[] = Array.from({ length: 20 }, (_: unknown, i: number): IHumanHairCard =>
    lay(order(15).map((hair: number): number => 15 * i + hair), 0.02));
  const { shade, cutoff }: IHumanHairAtlas = bakeHumanHairAtlas(strands, colourHumanHair(strands, sky, null), sky, cards, 256);
  let covered: number = 0;
  let kept: number = 0;
  let next: number = 0;
  for (let at: number = 3; at < shade.length; at += 4) {
    covered += shade[at]! / 255;
    if (shade[at]! / 255 >= cutoff) ++kept;
    if (Math.round(255 * cutoff) - 1 === shade[at]!) ++next;
  }
  // One level lower would keep more than there is. Bytes round each texel.
  assert.ok(kept <= covered + shade.length / 4 / 510);
  assert.ok(kept + next >= covered - shade.length / 4 / 510);
});

test("hair in locks is covered by cards that face out, and single hairs stay", (): void => {
  const strands: ReturnType<typeof hang> = hang(300);
  const shade: IHumanHairShade = light(strands) as IHumanHairShade;
  const { cards, ribbons }: IHumanHairCover = coverHumanHair(strands, shade, CENTRE, null, null);
  assert.equal(ribbons.positions.length, 30 * 6 * POINTS);
  const { positions, indices, normals, uvs, colors }: IAutoMovieMesh = cards!.mesh;
  assert.equal(normals!.length, positions.length);
  assert.ok(uvs!.every((value: number): boolean => value >= 0 && value <= 1));
  assert.ok(colors!.every((value: number): boolean => value >= 0 && value <= 1));
  // Each side of a card has triangles of its own, and the limit counts one side.
  assert.ok(indices!.length > 0 && indices!.length / 6 <= 60_000);
  for (let i: number = 0; i < indices!.length; i += 3) {
    const [a, b, c]: AutoMovieVector3Tuple[] = [0, 1, 2].map((k: number): AutoMovieVector3Tuple => {
      const at: number = 3 * indices![i + k]!;
      return [positions[at]!, positions[at + 1]!, positions[at + 2]!];
    });
    const u: number[] = b!.map((value: number, k: number): number => value - a![k]!);
    const v: number[] = c!.map((value: number, k: number): number => value - a![k]!);
    const x: number = u[1]! * v[2]! - u[2]! * v[1]!;
    const z: number = u[0]! * v[1]! - u[1]! * v[0]!;
    assert.equal(x * a![0] + z * a![2] > 0, i % 12 < 6, "the first two of four triangles face out");
    // The locks hang on either side of a part, and no card goes from one to the other.
    assert.ok(a![2] * b![2] > 0 && a![2] * c![2] > 0, "a card crosses the part");
  }
  // Hair without locks stays hair by hair.
  const { locks: _, ...loose }: ReturnType<typeof hang> = strands;
  const single: IHumanHairCover = coverHumanHair(loose, shade, CENTRE, null, null);
  assert.equal(single.cards, null);
  assert.equal(single.ribbons.positions.length, 300 * 6 * POINTS);
});

test("a mixture dyes whole hairs, and hair under hair is darker", (): void => {
  const strands: IHumanHairStrands = hang(400);
  const { sky }: ReturnType<typeof light> = light(strands);
  const mixed: Float32Array = colourHumanHair(strands, sky, { share: 0.5, pigment: [0.5, 0.25, 0.125] });
  let white: number = 0;
  for (let i: number = 0; i < 400; ++i) {
    const ratios: Set<string> = new Set();
    for (let k: number = 0; k < POINTS; ++k) {
      const at: number = 3 * (POINTS * i + k);
      ratios.add((mixed[at + 2]! / mixed[at]!).toFixed(4));
    }
    assert.equal(ratios.size, 1);
    if (ratios.has("1.0000")) ++white;
    else assert.ok(ratios.has("0.2500"));
  }
  // Four standard deviations of 400 even draws.
  assert.ok(Math.abs(white - 200) <= 40);
  const open: Float32Array = colourHumanHair(strands, sky, null);
  const deep: Float32Array = colourHumanHair(strands, sky.map((): number => 0), null);
  assert.ok(open.every((value: number, at: number): boolean => value <= 1 && deep[at]! < value));
});
