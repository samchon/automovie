import { AutoMovieGeometryMath } from "@automovie/geometry";
import { HUMAN_HAIR_RADIUS } from "./HUMAN_HAIR_RADIUS";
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

const HEAD: Parameters<typeof coverHumanHair>[2] = { centre: CENTRE, height: 0.117 };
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
      positions[at] = depth * AutoMovieGeometryMath.cos(angle);
      positions[at + 1] = 1.65 - 0.2 * k / (POINTS - 1);
      positions[at + 2] = depth * AutoMovieGeometryMath.sin(angle);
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
      massed: Uint8Array.from({ length: count }, (_: unknown, i: number): number => i % 10 === 0 ? 0 : 1),
      tied: new Uint8Array(count),
    },
  };
}

function light(strands: IHumanHairStrands): Pick<IHumanHairShade, "open" | "sky" | "tilts"> {
  return {
    sky: new Float32Array(strands.count * strands.points).fill(1),
    tilts: new Float32Array(3 * strands.count * strands.points),
    open: (): number => 1,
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
  const { size, tiles }: ReturnType<typeof packHumanHairTiles> = packHumanHairTiles(strips, 512, 2);
  assert.equal(size, 512);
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
  // Forty strips of at least eight texels with their gaps take 64 texels, whose edge comes by doubling.
  const small: ReturnType<typeof packHumanHairTiles> = packHumanHairTiles(strips, 16, 2);
  assert.equal(small.size, 64);
  assert.ok(small.tiles.every(({ x, y, width, height }: IHumanHairTile): boolean => x + width + 2 <= 64 && y + height + 2 <= 64));
});

test("a picture covers what its hairs cover, whatever the size of a texel", (): void => {
  const strands: ReturnType<typeof hang> = hang(2);
  const colours: Float32Array = new Float32Array(6 * POINTS).fill(0.5);
  const sky: Float32Array = new Float32Array(2 * POINTS).fill(1);
  const card: IHumanHairCard = lay([0], 0.001);
  // One upright hair of 67 micrometres, which is drawn as a single thin one.
  const radii: Float32Array = new Float32Array(2 * POINTS).fill(HUMAN_HAIR_RADIUS);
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
    assert.ok(Math.abs(cover - 2 * HUMAN_HAIR_RADIUS / card.width) < 0.5 / 255, `${cover} at ${size}`);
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

test("hair in locks is covered by strips, strokes and a core, and single hairs stay", (): void => {
  const count: number = 3_000;
  const strands: ReturnType<typeof hang> = hang(count);
  const shade: ReturnType<typeof light> = light(strands);
  const { core, cards, strokes, ribbons }: IHumanHairCover = coverHumanHair(strands, shade, HEAD, null);
  // Every single hair is a ribbon, and so is one of a thin lock.
  assert.ok(ribbons.positions.length >= count / 10 * 6 * POINTS && ribbons.positions.length < count / 2 * 6 * POINTS);
  const { positions, indices, normals, uvs, colors }: IAutoMovieMesh = cards!.mesh;
  assert.equal(normals!.length, positions.length);
  assert.ok(uvs!.every((value: number): boolean => value >= 0 && value <= 1));
  assert.ok(colors!.every((value: number): boolean => value >= 0 && value <= 1));
  assert.ok(indices!.length > 0 && positions.length / 3 <= 34_000);
  for (let i: number = 0; i < indices!.length; i += 12) {
    const corners: readonly number[] = Array.from(indices!.slice(i, i + 12));
    // A quadrangle is wound once for each of its sides.
    assert.deepEqual(corners.slice(6), [corners[0], corners[2], corners[1], corners[3], corners[5], corners[4]]);
    // The locks hang on either side of a part, and no strip goes from one to the other.
    const sides: Set<number> = new Set(corners.map((corner: number): number => Math.sign(positions[3 * corner + 2]!)));
    assert.equal(sides.size, 1, "a strip crosses the part");
  }
  // The light falls on the way out of the head, whichever way a strip lies.
  for (let at: number = 0; at < positions.length; at += 3)
    assert.ok(normals![at]! * positions[at]! + normals![at + 2]! * positions[at + 2]! > 0);

  // A stroke shows the side that looks away from the head.
  assert.ok(strokes!.indices!.length > 0 && strokes!.positions.length / 3 + positions.length / 3 <= 64_000);
  for (let i: number = 0; i < strokes!.indices!.length; i += 3) {
    const [a, b, c]: AutoMovieVector3Tuple[] = [0, 1, 2].map((k: number): AutoMovieVector3Tuple => {
      const at: number = 3 * strokes!.indices![i + k]!;
      return [strokes!.positions[at]!, strokes!.positions[at + 1]!, strokes!.positions[at + 2]!];
    });
    const u: number[] = b!.map((value: number, k: number): number => value - a![k]!);
    const v: number[] = c!.map((value: number, k: number): number => value - a![k]!);
    assert.ok((u[1]! * v[2]! - u[2]! * v[1]!) * a![0] + (u[0]! * v[1]! - u[1]! * v[0]!) * a![2] > 0);
  }

  // The core lies in the hair, which hangs 11 centimetres from the axis, within two cells of it.
  const inside: IAutoMovieMesh = core!.mesh;
  const { atlas: { size, shade: streaks, flow } }: NonNullable<IHumanHairCover["core"]> = core!;
  let low: number = Infinity;
  let high: number = -Infinity;
  for (let at: number = 1; at < inside.positions.length; at += 3) {
    low = Math.min(low, inside.positions[at]!);
    high = Math.max(high, inside.positions[at]!);
  }
  for (let i: number = 0; i < inside.positions.length / 3; ++i) {
    const column: number = Math.min(size - 1, Math.floor(inside.uvs![2 * i]! % 1 * size));
    const texel: number = 4 * (size * Math.min(size - 1, Math.floor(inside.uvs![2 * i + 1]! * size)) + column);
    // Upright hair: across it runs along the row, and each hair lies in the open.
    assert.ok(flow[texel]! >= 250 && flow[texel + 3]! === 255);
    // It is masked out at its hem and whole at its top, whichever hair the column shows.
    const height: number = (inside.positions[3 * i + 1]! - low) / (high - low);
    if (height < 0.02) assert.ok(streaks[texel + 3]! < 0.47 * 255);
    if (height > 0.98) assert.ok(streaks[texel + 3]! >= 0.47 * 255);
  }
  assert.equal(new Set(inside.indices!).size, inside.positions.length / 3);
  for (let at: number = 0; at < inside.positions.length; at += 3)
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(inside.positions[at]!, inside.positions[at + 2]!) - 0.111) < 0.01);
  // A cut without hair that closes has no core.
  assert.equal(coverHumanHair({ ...strands, locks: { ...strands.locks, massed: new Uint8Array(count) } }, shade, HEAD, null).core, null);
  // Two hairs by themselves are no lock, and a strip would show them as a band.
  const pair: IHumanHairCover = coverHumanHair(
    { ...strands, locks: { ...strands.locks, singles: Uint8Array.from({ length: count }, (_: unknown, i: number): number => i < 2 ? 0 : 1) } },
    shade, HEAD, null,
  );
  assert.equal(pair.cards, null);
  assert.equal(pair.ribbons.positions.length, count * 6 * POINTS);
  // A hair 15 millimetres outside the others is seen by itself, and no strip reaches out to it.
  const apart: Float64Array = strands.positions.slice();
  for (let at: number = 3 * POINTS; at < 6 * POINTS; at += 3) for (const axis of [0, 2]) apart[at + axis]! *= 0.125 / 0.11;
  const stray: IHumanHairCover = coverHumanHair({ ...strands, positions: apart }, shade, HEAD, null);
  const reach = ({ positions: at }: IAutoMovieMesh): number => {
    let most: number = 0;
    for (let i: number = 0; i < at.length; i += 3) most = Math.max(most, AutoMovieGeometryMath.hypot(at[i]!, at[i + 2]!));
    return most;
  };
  assert.ok(reach(stray.cards!.mesh) < 0.12 && reach(stray.ribbons) > 0.12);
  // Hair without locks stays hair by hair.
  const { locks: _, ...loose }: ReturnType<typeof hang> = strands;
  const single: IHumanHairCover = coverHumanHair(loose, shade, HEAD, null);
  assert.deepEqual([single.core, single.cards, single.strokes], [null, null, null]);
  assert.equal(single.ribbons.positions.length, count * 6 * POINTS);
});

test("a mixture dyes whole hairs, and hair under hair is darker", (): void => {
  const strands: IHumanHairStrands = hang(400);
  const { sky }: ReturnType<typeof light> = light(strands);
  const mixed: Float32Array = colourHumanHair(strands, sky, { share: 0.5, pigment: [0.5, 0.25, 0.125], white: [1, 1, 1], dye: null });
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
