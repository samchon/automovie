import { encodeHumanSrgb } from "../skin-appearance/encodeHumanSrgb";
import { HUMAN_HAIR_ATLAS_GAP } from "./HUMAN_HAIR_ATLAS_GAP";
import { HUMAN_HAIR_RADIUS } from "./HUMAN_HAIR_RADIUS";
import type { IHumanHairAtlas } from "./IHumanHairAtlas";
import type { IHumanHairCard } from "./IHumanHairCard";
import type { IHumanHairRandom } from "./IHumanHairRandom";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanHairTile } from "./IHumanHairTile";
import { createHumanHairRandom } from "./createHumanHairRandom";
import { cutHumanHair } from "./cutHumanHair";
import { dimHumanHair } from "./dimHumanHair";
import { halveHumanHairTurn } from "./halveHumanHairTurn";
import { packHumanHairTiles } from "./packHumanHairTiles";

/**
 * Draw the hairs of every strip into its own picture.
 *
 * Each strip shows its own hairs where they lie. A hair that stands for
 * several is drawn as up to four thin ones, spread over 0.8 mm and a little
 * shorter, by at most 3 mm, or a level cut would fray. Its true width goes to the
 * texels it covers, so none is drawn wider to be seen. Directions are averaged as doubled angles,
 * because a hair has no sign. Hairs are laid over one another from the head outward,
 * so the outer ones show and the picture holds the depth of the lock.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): of the raster of its card atlas
 *   the thin hairs, their spread and shortening of 7.5 percent. It averages all hairs of a
 *   texel, and has no bound of 3 mm
 *
 * @param strands Hair of the cut.
 * @param colours Shade of every point, three factors each.
 * @param sky Share of the sky's light at every point.
 * @param cards Strips that carry it.
 * @param edge Usual edge of the images, texels.
 * @param hair Half width of one real hair, metres. A thicker one stands for several.
 */
export function bakeHumanHairAtlas(
  strands: IHumanHairStrands,
  colours: Float32Array,
  sky: Float32Array,
  cards: readonly IHumanHairCard[],
  edge: number,
  hair: number = HUMAN_HAIR_RADIUS,
  layout?: ReturnType<typeof packHumanHairTiles>,
): IHumanHairAtlas {
  const { size, tiles }: ReturnType<typeof packHumanHairTiles> = layout ?? packHumanHairTiles(
    cards,
    edge,
    HUMAN_HAIR_ATLAS_GAP,
  );
  const shade: Uint8Array = new Uint8Array(4 * size * size);
  const flow: Uint8Array = new Uint8Array(4 * size * size).fill(255);
  for (let at: number = 0; at < flow.length; at += 4) {
    flow[at + 1] = 128;
    flow[at + 2] = 0;
  }
  const counts: Uint32Array = new Uint32Array(256);
  let covered: number = 0;
  cards.forEach((card: IHumanHairCard, i: number): void =>
    draw(card, tiles[i]!),
  );

  return { size, tiles, shade, flow, cutoff: cutHumanHair(counts, covered) };

  function draw(
    card: IHumanHairCard,
    { x, y, width: w, height: h }: IHumanHairTile,
  ): void {
    const { group: { members }, paths, along, rails, columns, length }: IHumanHairCard = card;
    const { points, radii, keys }: IHumanHairStrands = strands;
    // Shade, coverage, doubled direction and open light of every texel.
    const cells: Float32Array = new Float32Array(CELL * w * h);
    const depths: Float64Array = Float64Array.from(
      members,
      (_: number, m: number): number => {
        let sum: number = 0;
        for (let j: number = 0; j < points; ++j)
          sum += paths[3 * (points * m + j) + 2]!;
        return sum;
      },
    );
    const order: number[] = members.map((_: number, m: number): number => m)
      .sort((a: number, b: number): number => depths[a]! - depths[b]!);
    // Half the width of the strip at each station, metres.
    const wings: Float64Array = along.map((_: number, j: number): number => {
      const left: number = 3 * columns * j;
      const right: number = left + 3 * (columns - 1);
      const [dx, dy, dz]: readonly [number, number, number] =
        [rails[right]! - rails[left]!, rails[right + 1]! - rails[left + 1]!, rails[right + 2]! - rails[left + 2]!];
      return Math.max(1e-6, Math.sqrt(dx * dx + dy * dy + dz * dz) / 2);
    });
    for (const m of order) {
      const member: number = members[m]!;
      const random: IHumanHairRandom = createHumanHairRandom(
        keys[member]! ^ COPIES,
      );
      const copies: number = Math.max(
        1,
        Math.min(4, Math.round(radii[points * member]! / hair)),
      );
      for (let copy: number = 0; copy < copies; ++copy) {
        const aside: number = copy === 0 ? 0 : random.signed();
        const start: number = paths[3 * points * m + 1]!;
        const tip: number = paths[3 * (points * m + points - 1) + 1]!;
        const end: number = copy === 0
          ? 1
          : 1 - Math.min(0.075, SHORTER / Math.max(1e-6, (tip - start) * length)) * random.next();
        for (let j: number = 1; j < points; ++j) {
          const b: number = 3 * (points * m + j);
          const a: number = b - 3;
          const v0: number = paths[a + 1]!;
          const v1: number = paths[b + 1]!;
          const wing: number = (wings[j - 1]! + wings[j]!) / 2;
          const over: number = (paths[b]! - paths[a]!) * wing;
          const down: number = (v1 - v0) * length;
          const square: number = over * over + down * down || 1;
          const slant: number = Math.min(
            4,
            Math.sqrt(square) / Math.max(1e-9, down),
          );
          const cosine: number = (down * down - over * over) / square;
          const sine: number = 2 * over * down / square;
          const from: number = points * member + j - 1;
          const last: number = Math.min(h, Math.ceil(v1 * h - 0.5));
          for (
            let row: number = Math.max(0, Math.ceil(v0 * h - 0.5));
            row < last;
            ++row
          ) {
            const v: number = (row + 0.5) / h;
            const t: number = (v - v0) / (v1 - v0);
            const q: number = (v - start) / (tip - start);
            if (q >= end) break;
            const scale: number = w / (2 * wing);
            const place: number = ((paths[a]! +
              t * (paths[b]! -
              paths[a]!)) +
              1) * w / 2 +
              aside * SPREAD * (0.45 + 0.55 * q) * scale;
            const half: number = slant * scale * (radii[from]! +
              t * (radii[from +
              1]! -
              radii[from]!)) /
              copies;
            const open: number = dimHumanHair(
              sky[from]! + t * (sky[from + 1]! - sky[from]!),
            );
            const low: number = place - half;
            const high: number = place + half;
            for (
              let column: number = Math.max(0, Math.floor(low));
              column < Math.min(w, high);
              ++column
            ) {
              const share: number = Math.min(column + 1, high) -
                Math.max(column, low);
              const at: number = CELL * (w * row + column);
              for (let c: number = 0; c < 3; ++c) {
                const colour: number = colours[3 * from +
                  c]! +
                  t * (colours[3 * from +
                  3 +
                  c]! -
                  colours[3 * from +
                  c]!);
                cells[at + c]! += share * (colour - cells[at + c]!);
              }
              cells[at + 3]! += share * (1 - cells[at + 3]!);
              cells[at + 4]! += share * (cosine - cells[at + 4]!);
              cells[at + 5]! += share * (sine - cells[at + 5]!);
              cells[at + 6]! += share * (open - cells[at + 6]!);
            }
          }
        }
      }
    }
    // The mean shade fills the empty texels, so no edge fades to black.
    const mean: [number, number, number] = [0, 0, 0];
    let mass: number = 0;
    for (let at: number = 0; at < cells.length; at += CELL) {
      for (let c: number = 0; c < 3; ++c) mean[c]! += cells[at + c]!;
      mass += cells[at + 3]!;
    }
    for (let c: number = 0; c < 3; ++c) mean[c]! /= mass || 1;
    covered += mass;
    for (let row: number = -HUMAN_HAIR_ATLAS_GAP; row < h + HUMAN_HAIR_ATLAS_GAP; ++row)
      for (let column: number = -HUMAN_HAIR_ATLAS_GAP; column < w + HUMAN_HAIR_ATLAS_GAP; ++column) {
        const to: number = size * (y + row) + x + column;
        const inside: boolean = row >= 0 &&
          row < h &&
          column >= 0 &&
          column < w;
        const at: number = CELL *
          (w * Math.max(0, Math.min(h - 1, row)) +
          Math.max(0, Math.min(w - 1, column)));
        const cover: number = cells[at + 3]!;
        for (let c: number = 0; c < 3; ++c)
          shade[4 * to +
            c] =
            encodeHumanSrgb(cover > 0.02 ? cells[at + c]! / cover : mean[c]!);
        const alpha: number = inside ? Math.round(255 * cover) : 0;
        shade[4 * to + 3] = alpha;
        if (inside) ++counts[alpha]!;
        const cosine: number = cells[at + 4]!;
        const sine: number = cells[at + 5]!;
        const agreement: number = Math.sqrt(cosine * cosine + sine * sine);
        // A quarter turn leads to across the hair.
        const [along, aside]: readonly [number, number] = agreement > 1e-6
          ? halveHumanHairTurn(cosine, sine, agreement)
          : [1, 0];
        flow[4 * to] = Math.round(127.5 + 127.5 * along);
        flow[4 * to + 1] = Math.round(127.5 - 127.5 * aside);
        flow[4 * to +
          2] =
          Math.round(255 * Math.min(1, cover > 0.02 ? agreement / cover : 1));
        flow[4 * to +
          3] =
          Math.round(255 * (cover > 0.02 ? cells[at + 6]! / cover : 1));
      }
  }
}

/** Numbers of one texel while it is drawn. */
const CELL: number = 7;

/** Reach of the thin hairs that one drawn hair stands for, metres. */
const SPREAD: number = 0.0008;

/** ESTIMATE: most that a thin hair ends before the one it stands beside, metres. */
const SHORTER: number = 0.003;

/** Opens the copies of a hair apart from its growth. */
const COPIES: number = 0x3ad8025f;
