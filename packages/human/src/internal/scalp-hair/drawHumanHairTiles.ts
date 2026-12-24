import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import { HUMAN_HAIR_TILES } from "./HUMAN_HAIR_TILES";
import { HUMAN_HAIR_TILE_SHADE } from "./HUMAN_HAIR_TILE_SHADE";
import type { IHumanHairAtlas } from "./IHumanHairAtlas";
import type { IHumanHairRandom } from "./IHumanHairRandom";
import { createHumanHairRandom } from "./createHumanHairRandom";
import { cutHumanHair } from "./cutHumanHair";
import { easeHumanHair as ease } from "./easeHumanHair";
import { encodeHumanHairShade } from "./encodeHumanHairShade";

/**
 * Draw the six tiles of hair that every card shows one of.
 *
 * From tile to tile the hairs grow fewer and gather into fewer clumps. The first two
 * are for the inner cards, the next two for the outer ones and the last two for the
 * thin ones that break the surface up. A hair starts and ends by itself, thins
 * toward its tip and lies over the ones behind it.
 *
 * @reference any-hair native/src/card_geometry.cpp at 9279ff13 (Apache-2.0),
 *   `make_strands` and `rasterize_tile`, ported with their numbers but for three. Its
 *   hairs are drawn wide, for painted heads. Here twice as many are half as wide,
 *   0.1 mm on a card of 25 mm. Their shades differ by three tenths as those of single
 *   hairs do, and not by three to one. The direction of the hairs is kept in place
 *   of a normal, because the light stretches along it.
 *
 * @param blend Pigmented strands of a mixture, null for a single colour.
 */
export function drawHumanHairTiles(
  blend: IHumanHairBlend | null,
): IHumanHairAtlas {
  return blend === null ? plain ??= draw(null) : draw(blend);
}

/** The tiles of every single colour, which no cut changes. */
let plain: IHumanHairAtlas | null = null;

function draw(blend: IHumanHairBlend | null): IHumanHairAtlas {
  const { size, across, down, gap }: typeof HUMAN_HAIR_TILES = HUMAN_HAIR_TILES;
  const shade: Uint8Array = new Uint8Array(4 * size * size);
  const flow: Uint8Array = new Uint8Array(4 * size * size);
  const base: number = encodeHumanHairShade(HUMAN_HAIR_TILE_SHADE);
  for (let at: number = 0; at < shade.length; at += 4) {
    shade.fill(base, at, at + 3);
    flow[at] = 255;
    flow[at + 1] = 128;
    flow[at + 2] = 255;
    flow[at + 3] = 255;
  }
  const wide: number = Math.floor(size / across) - 2 * gap;
  const high: number = size / down - 2 * gap;
  const counts: Uint32Array = new Uint32Array(256);
  let covered: number = 0;
  const tiles: { x: number; y: number; width: number; height: number }[] = COUNTS.map(
    (_: number, tile: number) => ({
      x: Math.floor(size / across) * (tile % across) + gap,
      y: size / down * Math.floor(tile / across) + gap,
      width: wide,
      height: high,
    }),
  );
  tiles.forEach(({ x, y }, tile: number): void => {
    const hairs: readonly IHair[] = grow(tile, blend);
    const cells: Float32Array = new Float32Array(CELL * wide * SAMPLES);
    for (let row: number = 0; row < high; ++row) {
      cells.fill(0);
      const v: number = (row + 0.5) / high;
      for (const hair of hairs) {
        if (v < hair.root || v > hair.tip) continue;
        const along: number = (v - hair.root) / (hair.tip - hair.root);
        const phase: number = hair.phase + hair.wave * v;
        const swell: number = Math.sin(Math.PI * v);
        const middle: number = hair.offset + (hair.target - hair.offset) * ease(0, 1.25, along) +
          hair.amplitude * Math.sin(phase) * swell;
        const half: number = hair.width * (0.64 + 0.36 * ease(0, 0.16, along)) * (1 - 0.91 * ease(0.61, 1, along));
        const cover: number = ease(0, 0.064, along) * (1 - ease(0.82, 1, along));
        // Slope of the hair on a card eight times as long as it is wide.
        const lean: number = Math.atan(
          ((hair.target - hair.offset) * 3.84 * along * (1 - 0.8 * along) / (hair.tip - hair.root) +
            hair.amplitude * (hair.wave * Math.cos(phase) * swell + Math.PI * Math.sin(phase) * Math.cos(Math.PI * v))) / 8,
        );
        const span: number = wide * SAMPLES;
        const last: number = Math.min(span - 1, Math.floor((middle + half) * span - 0.5));
        for (
          let j: number = Math.max(0, Math.ceil((middle - half) * span - 0.5));
          j <= last;
          ++j
        ) {
          const side: number = ((j + 0.5) / span - middle) / half;
          const alpha: number = cover * ease(0, 1, (1 - Math.abs(side)) * 4.8);
          if (alpha <= 0) continue;
          const at: number = CELL * j;
          cells[at]! += alpha * (1 - cells[at]!);
          const light: number = hair.shade * (0.78 + 0.22 * (1 - side * side)) * (0.77 + 0.23 * ease(0, 1, 2.2 * along));
          for (let c: number = 0; c < 3; ++c)
            cells[at + 1 + c]! += alpha * (light * hair.dye[c]! - cells[at + 1 + c]!);
          cells[at + 4]! += alpha * (lean - cells[at + 4]!);
          cells[at + 5]! += alpha * (0.55 + 0.38 * hair.depth + 0.07 * (1 - Math.abs(side)) - cells[at + 5]!);
        }
      }
      for (let column: number = 0; column < wide; ++column) {
        const sum: number[] = [0, 0, 0, 0, 0, 0];
        for (let s: number = 0; s < SAMPLES; ++s)
          for (let c: number = 0; c < CELL; ++c)
            sum[c]! += cells[CELL * (SAMPLES * column + s) + c]! / SAMPLES;
        const cover: number = sum[0]!;
        const alpha: number = Math.round(255 * cover);
        ++counts[alpha]!;
        covered += cover;
        const to: number = 4 * (size * (y + row) + x + column);
        shade[to + 3] = alpha;
        if (cover < 0.02) continue;
        for (let c: number = 0; c < 3; ++c)
          shade[to + c] = encodeHumanHairShade(sum[1 + c]! / cover);
        flow[to] = Math.round(127.5 + 127.5 * Math.cos(sum[4]! / cover));
        flow[to + 1] = Math.round(127.5 - 127.5 * Math.sin(sum[4]! / cover));
        flow[to + 3] = Math.round(255 * sum[5]! / cover);
      }
    }
  });
  return { size, tiles, shade, flow, cutoff: cutHumanHair(counts, covered) };
}

/** One hair of a tile, in shares of the tile's width and height. */
interface IHair {
  readonly offset: number;

  /** Where its clump draws it to. */
  readonly target: number;
  readonly width: number;
  readonly root: number;
  readonly tip: number;
  readonly amplitude: number;
  readonly phase: number;
  readonly wave: number;
  readonly shade: number;
  readonly depth: number;
  readonly dye: readonly number[];
}

function grow(tile: number, blend: IHumanHairBlend | null): readonly IHair[] {
  const random: IHumanHairRandom = createHumanHairRandom(
    Math.imul(tile + 1, 0x9e3779b9),
  );
  const next = (): number => random.next();
  next();
  const count: number = COUNTS[tile]!;
  const clumps: number = CLUMPS[tile]!;
  return Array.from({ length: count }, (_: unknown, i: number): IHair => {
    const offset: number = (i + 0.12 + 0.75 * next()) / count;
    const middle: number = (Math.floor(offset * clumps) + 0.5) / clumps;
    const centre: number = offset + (middle - offset) * (0.18 + 0.45 * next());
    const strays: boolean = next() < 0.23 && tile >= 4;
    const depth: number = next();
    return {
      offset,
      target: 0.5 + (centre - 0.5) * (strays ? 0.96 : 0.74 - 0.052 * tile),
      width: (0.53 + 1.16 * next()) * WIDTHS[Math.floor(tile / 2)]! / 2,
      root: 0.097 * next() ** 2,
      tip: 1 - (0.06 + 0.025 * tile) * next() ** 2,
      amplitude: (0.002 + 0.008 * next()) * (strays ? 2.35 : 1),
      phase: 2 * Math.PI * next(),
      wave: 2 * Math.PI * (0.33 + 0.8 * next()),
      shade: HUMAN_HAIR_TILE_SHADE * (0.78 + 0.6 * next()),
      depth,
      dye: blend !== null && next() >= blend.share ? blend.pigment : WHITE,
    };
  }).sort((a: IHair, b: IHair): number => a.depth - b.depth);
}

/** Hairs of each tile, twice the source's. */
const COUNTS: readonly number[] = [656, 556, 472, 380, 272, 184];

/** Clumps that they gather into. */
const CLUMPS: readonly number[] = [12, 9, 7, 6, 5, 3];

/** Mean half width of the source's hairs in each pair of tiles, shares of the tile. */
const WIDTHS: readonly number[] = [0.0039, 0.0035, 0.0030];

/** Samples across a texel. */
const SAMPLES: number = 3;

/** Numbers of one sample: cover, shade, slope and openness. */
const CELL: number = 6;

/** Dye of a strand that shows the material's own colour. */
const WHITE: readonly number[] = [1, 1, 1];
