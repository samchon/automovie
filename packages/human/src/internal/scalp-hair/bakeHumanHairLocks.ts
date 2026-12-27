import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import { decodeHumanSrgb } from "../skin-appearance/decodeHumanSrgb";
import { encodeHumanSrgb } from "../skin-appearance/encodeHumanSrgb";
import type { IHumanHairAtlas } from "./IHumanHairAtlas";
import type { IHumanHairLockCard } from "./IHumanHairLockCard";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanHairTile } from "./IHumanHairTile";
import { dyeHumanHair } from "./dyeHumanHair";
import { halveHumanHairTurn } from "./halveHumanHairTurn";

/**
 * Draw the hairs of every lock into the picture of its own strip.
 *
 * A hair is drawn as itself and three thin ones beside it, a little shorter, each along
 * its own way over the rows that the strip kept. Their optical depths add up before they
 * become a coverage, so a dense place closes and a thin one stays open. A strip fades
 * beside its hairs, over the first centimetre from its root and at its tip, and its coverage is bounded, so no strip
 * wipes out those under it. It also fades toward its own rims, or they would stand as
 * straight lines at the outline. Behind the head few strips overlap, so the rim is narrower
 * there. Directions are averaged as doubled angles, because a hair has
 * no sign.
 *
 * A picture as wide as its strip shows few hairs, and many strips over each other would look
 * like smooth paint. So a grain of the breadth of hairs runs along each strip, in its colour
 * and in the coverage where that is neither empty nor full.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the raster of its card
 *   atlas, the opacity, shade and grain that its portrait takes from it, and the rim of its
 *   live strips
 *
 * @param strands Hair of the cut.
 * @param sky Share of the sky's light at every point.
 * @param centre Middle of the head, figure metres.
 * @param cards Strips that carry it.
 * @param blend Colours of the hairs, null where they are all alike.
 * @returns Pictures whose fourth channel of `flow` is the light that reaches the hair.
 */
export function bakeHumanHairLocks(
  strands: IHumanHairStrands,
  sky: Float32Array,
  centre: AutoMovieVector3Tuple,
  cards: readonly IHumanHairLockCard[],
  blend: IHumanHairBlend | null,
): Omit<IHumanHairAtlas, "cutoff"> {
  const { count, points, positions, keys }: IHumanHairStrands = strands;
  const { pad, tiles }: ReturnType<typeof arrange> = arrange(cards.length);
  const shade: Uint8Array = new Uint8Array(4 * SIZE * SIZE);
  const flow: Uint8Array = new Uint8Array(4 * SIZE * SIZE);
  // The colour where no hair says which it is.
  const mean: AutoMovieVector3Tuple = blend === null
    ? [1, 1, 1]
    : blend.pigment.map((value: number, c: number): number =>
      blend.share * blend.white[c]! + (1 - blend.share) * value) as unknown as AutoMovieVector3Tuple;
  const diameter: number = DIAMETER * FULL / count;
  cards.forEach((card: IHumanHairLockCard, i: number): void =>
    draw(card, i, tiles[i]!),
  );
  return { size: SIZE, tiles, shade, flow };

  function draw(
    card: IHumanHairLockCard,
    i: number,
    { x, y, width: w, height: h }: IHumanHairTile,
  ): void {
    const { group: { members }, paths, deep, crossed, length }: IHumanHairLockCard = card;
    const axis: number = deep ? 1 : 0;
    const cells: Float32Array = new Float32Array(CELL * w * h);
    const sparse: number = Math.min(1, 0.35 + 0.08 * members.length);
    const entry: number = Math.min(ENTRY, ROOT / length);
    const strength: number = diameter * (crossed ? 0.78 : 1) * sparse;
    const grain: Float64Array = streak(card, i, w);
    members.forEach((member: number, m: number): void => {
      const key: number = keys[member]!;
      const seed: number = hash(key + 137);
      const variation: number = 0.5 + 0.5 * (hash(key + 349) - 0.5);
      const base: number = 3 * points * m;
      const start: number = paths[base + 2]!;
      const inverse: number = 1 / Math.max(1e-8, paths[base + 3 * points - 1]! - start);
      const way: Float64Array = project(card, m);
      const copies: readonly { readonly aside: number; readonly end: number; readonly taper: number }[] =
        [0, 1, 2, 3].map((copy: number) => ({
          aside: copy === 0 ? 0 : 2 * hash(Math.imul(key, 31) + copy) - 1,
          end: 1 / (1 - (copy === 0 ? 0.05 : 0.14) * hash(Math.imul(key, 53) + copy)),
          taper: 0.52 + 0.24 * hash(Math.imul(key, 71) + copy),
        }));
      for (let j: number = 1; j < points; ++j) {
        const from: number = base + 3 * (j - 1);
        const to: number = from + 3;
        const v0: number = paths[from + 2]!;
        const span: number = paths[to + 2]! - v0;
        const first: number = Math.max(0, Math.ceil(v0 * h - 0.5));
        const last: number = Math.min(h, Math.ceil(paths[to + 2]! * h - 0.5));
        if (first >= last || span <= 0) continue;
        const wing: number = (way[2 * j - 1]! + way[2 * j + 1]!) / 2;
        const left: number = way[2 * j - 2]!;
        const across: number = way[2 * j]! - left;
        const over: number = across * wing;
        const down: number = span * length;
        const norm: number = 1 / Math.max(1e-15, over * over + down * down);
        const cosine: number = (down * down - over * over) * norm;
        const sine: number = 2 * over * down * norm;
        const point: number = points * member + j;
        const dye: readonly number[] = dyeHumanHair(key, blend, j / (points - 1));
        const breadth: number = strength * w / (2 * wing);
        const spread: number = Math.min(0.32, 0.0008 / wing) * w / 2;
        for (let row: number = first; row < last; ++row) {
          const v: number = (row + 0.5) / h;
          const t: number = Math.min(1, Math.max(0, (v - v0) / span));
          const share: number = Math.min(1, Math.max(0, (v - start) * inverse));
          const height: number = paths[from + 1 - axis]! + t * (paths[to + 1 - axis]! - paths[from + 1 - axis]!);
          const depth: number = Math.min(1, Math.max(0, 0.5 + (deep ? -0.5 : 0.5) * height));
          const open: number = sky[point - 1]! + t * (sky[point]! - sky[point - 1]!);
          const middle: number = ((left + t * across) / 2 + 0.5) * w;
          for (const { aside, end, taper } of copies) {
            const progress: number = share * end;
            if (progress >= 1) continue;
            const mass: number = breadth * (1 - U.smoothstepBetween(taper, 1, progress));
            const place: number = middle + aside * spread * (0.45 + 0.55 * share);
            // Under a texel the weight goes to the two that it lies between.
            const half: number = Math.max(1, mass) / 2;
            const low: number = place - half;
            const high: number = place + half;
            for (
              let column: number = Math.max(0, Math.floor(low));
              column < Math.min(w, high);
              ++column
            ) {
              const part: number = (Math.min(column + 1, high) - Math.max(column, low)) * mass / (2 * half);
              const at: number = CELL * (w * row + column);
              cells[at]! += part;
              cells[at + 1]! += part * seed;
              cells[at + 2]! += part * variation;
              cells[at + 3]! += part * cosine;
              cells[at + 4]! += part * sine;
              cells[at + 5]! += part * depth;
              cells[at + 6]! += part * open;
              for (let c: number = 0; c < 3; ++c)
                cells[at + 7 + c]! += part * dye[c]!;
            }
          }
        }
      }
    });
    const light = (grey: number, column: number): number =>
      Math.min(
        1,
        decodeHumanSrgb(Math.min(1, grey)) * Math.max(0.28, 1 + 0.64 * grain[column]!),
      );
    const places: Float64Array = Float64Array.from(
      { length: w },
      (_: unknown, column: number): number =>
        Math.min(column + 0.5, w - column - 0.5),
    );
    // A texel without hair shows the mean colour under the grain of its column, and none of it.
    const bare: Uint8Array = Uint8Array.from(
      { length: 3 * w },
      (_: unknown, i: number): number =>
        encodeHumanSrgb(light(BARE, Math.floor(i / 3)) * mean[i % 3]!),
    );
    for (let row: number = 0; row < h; ++row) {
      const t: number = (row + 0.5) / h;
      const rim: number = (0.19 -
        0.1 * back(card, t)) *
        (0.65 +
        0.35 * U.smoothstepBetween(0, 0.15, t));
      const entered: number = 0.42 + 0.58 * U.smoothstepBetween(0, entry, t);
      const left: number = 1 - U.smoothstepBetween(0.84, 1, t);
      for (let column: number = 0; column < w; ++column) {
        const at: number = CELL * (w * row + column);
        const to: number = 4 * (SIZE * (y + row) + x + column);
        const mass: number = cells[at]!;
        if (mass === 0) {
          for (let c: number = 0; c < 3; ++c)
            shade[to +
            c] = bare[3 * column +
            c]!;
          flow.fill(255, to, to + 4);
          flow[to + 1] = 128;
          continue;
        }
        const edge: number = Math.min(
          1,
          places[column]! / Math.max(1.5, 0.095 * w),
        );
        const cover: number = Math.min(
          254 / 255,
          1 - AutoMovieGeometryMath.exp(-mass * edge * (1 + 0.22 * edge * mass / (0.65 + mass))),
        );
        const tone: number = Math.min(
          1,
          Math.max(
            0,
            0.5 + (cells[at + 2]! / mass - 0.5) * Math.sqrt(1 + Math.min(2, mass)),
          ),
        );
        const shine: number = light(
          greyAt(cells[at + 1]! / mass, tone, cells[at + 5]! / mass),
          column,
        );
        for (let c: number = 0; c < 3; ++c)
          shade[to +
          c] = encodeHumanSrgb(shine * (cells[at + 7 + c]! / mass));
        const thinned: number = AutoMovieGeometryMath.exp(
          -2 * ((1 - AutoMovieGeometryMath.pow(1 - cover, DEPTH)) / MOST),
        );
        const opacity: number = MOST * (1 - thinned) / (1 + thinned);
        const inside: number = U.smoothstepBetween(0, rim, places[column]! / w);
        const shown: number = opacity * inside * entered * left;
        shade[to +
          3] =
          Math.round(255 * Math.max(0, shown + 0.71 * shown * (1 - shown) * grain[column]!));
        const cosine: number = cells[at + 3]! / mass;
        const sine: number = cells[at + 4]! / mass;
        const length: number = Math.sqrt(cosine * cosine + sine * sine);
        // A quarter turn leads to across the hair.
        const [along, aside]: readonly [number, number] = halveHumanHairTurn(
          cosine,
          sine,
          length,
        );
        flow[to] = Math.round(127.5 + 127.5 * along);
        flow[to + 1] = Math.round(127.5 - 127.5 * aside);
        flow[to + 2] = Math.round(255 * Math.min(1, length));
        flow[to + 3] = Math.round(255 * (cells[at + 6]! / mass));
      }
    }
    // The gap around a picture goes on with its outermost texels.
    for (const picture of [shade, flow]) {
      for (let row: number = 0; row < h; ++row) {
        const from: number = 4 * (SIZE * (y + row) + x);
        const to: number = from + 4 * (w - 1);
        for (let column: number = 1; column <= pad; ++column) {
          picture.copyWithin(from - 4 * column, from, from + 4);
          picture.copyWithin(to + 4 * column, to, to + 4);
        }
      }
      const top: number = 4 * (SIZE * y + x - pad);
      const bottom: number = top + 4 * SIZE * (h - 1);
      for (let row: number = 1; row <= pad; ++row) {
        picture.copyWithin(top - 4 * SIZE * row, top, top + 4 * (w + 2 * pad));
        picture.copyWithin(
          bottom + 4 * SIZE * row,
          bottom,
          bottom + 4 * (w + 2 * pad),
        );
      }
    }
  }

  /** How far a strip lies behind the head and near its middle plane, at a share of its length. */
  function back(
    { rails, along, columns }: IHumanHairLockCard,
    v: number,
  ): number {
    let row: number = 1;
    while (row < along.length - 1 && along[row]! < v) ++row;
    const middle = (axis: number): number =>
      (rails[3 * columns * row +
        axis]! +
        rails[3 * columns * (row +
        1) - 3 +
        axis]!) / 2 -
        centre[axis]!;
    return U.smoothstepBetween(0.004, 0.073, -(middle(0) + 0.01)) *
      (1 -
      U.smoothstepBetween(0.055, 0.125, Math.abs(middle(2))));
  }

  /** Put a hair on the rows that its strip kept: where it lies across, and half the strip's width there. */
  function project(
    { group: { members }, rails, along, rows, columns, paths, halves, deep }: IHumanHairLockCard,
    m: number,
  ): Float64Array {
    const out: Float64Array = new Float64Array(2 * points);
    const size: number = 3 * columns;
    let row: number = 1;
    for (let j: number = 0; j < points; ++j) {
      const at: number = 3 * (points * m + j);
      const v: number = paths[at + 2]!;
      while (row < rows.length - 1 && v > along[rows[row]!]!) ++row;
      const a: number = rows[row - 1]!;
      const b: number = rows[row]!;
      const t: number = Math.min(
        1,
        Math.max(0, (v - along[a]!) / (along[b]! - along[a]! || 1)),
      );
      let dot: number = 0;
      let square: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        const rail = (side: number): number =>
          rails[size * a +
            side +
            k]! +
            t * (rails[size * b +
            side +
            k]! -
            rails[size * a +
            side +
            k]!);
        const left: number = rail(0);
        const half: number = (rail(size - 3) - left) / 2;
        dot +=
          (positions[3 * (points * members[m]! +
          j) +
          k]! -
          left -
          half) * half;
        square += half * half;
      }
      // Where the rails all but fold, the place in the lock is the safer one.
      const width: number = halves[2 * j + (deep ? 1 : 0)]!;
      const base: number = paths[at + (deep ? 1 : 0)]!;
      const trust: number = Math.min(1, 2 * square / (width * width));
      out[2 *
        j] =
        base + trust * Math.max(-0.8, Math.min(0.8, dot / Math.max(1e-12, square) - base));
      out[2 * j + 1] = Math.max(0.0003, 0.42 * width, Math.sqrt(square));
    }
    return out;
  }
}

/**
 * Grain across one strip, about zero, at three breadths of hair. One that is finer than the
 * columns of the picture is left out.
 */
function streak(
  { deep, halves }: IHumanHairLockCard,
  i: number,
  columns: number,
): Float64Array {
  let breadth: number = 0;
  for (let at: number = deep ? 1 : 0; at < halves.length; at += 2)
    breadth += 4 * halves[at]! / halves.length;
  const hairs: number = Math.min(120, Math.max(3, breadth / 0.00032));
  const print: number = hairs / columns;
  const start: number = 99 * (0.61803399 * i % 1);
  return Float64Array.from({ length: columns }, (
    _: unknown,
    column: number,
  ): number => {
    const u: number = start + print * (column + 0.5);
    return grainAt(u) * (1 - U.smoothstepBetween(0.55, 1.3, print)) +
      0.85 * grainAt(0.38 * u) * (1 - U.smoothstepBetween(1.35, 3, print)) +
      0.46 * grainAt(0.13 * u) * (1 - U.smoothstepBetween(3, 7, print));
  });
}

/** A step from one random height to the next, from minus to plus one half. */
function grainAt(u: number): number {
  const at: number = Math.floor(u);
  const [a, b]: number[] = [hash(at), hash(at + 1)];
  return a! + (b! - a!) * U.smoothstepBetween(0.06, 0.94, u - at) - 0.5;
}

/**
 * Set the pictures in a grid whose gaps last for the smaller levels of the image. A strip has
 * dozens of hairs across it and changes little along them, so its picture is the wider way across.
 */
function arrange(
  count: number,
): { readonly pad: number; readonly tiles: IHumanHairTile[] } {
  let least: number = Infinity;
  let columns: number = 1;
  let rows: number = count;
  for (let x: number = 1; x <= Math.min(count, Math.floor(SIZE / 6)); ++x) {
    const y: number = Math.ceil(count / x);
    if (y > Math.floor(SIZE / 6)) continue;
    const cost: number = (x * y -
      count) / count +
      0.25 * Math.abs(AutoMovieGeometryMath.log(x / (0.4 * y)));
    if (cost < least) [least, columns, rows] = [cost, x, y];
  }
  let pad: number = 1;
  while (
    pad < 8 &&
    SIZE % (2 *
    pad) === 0 &&
    SIZE >= Math.max(columns, rows) * 12 * pad
  )
    pad *= 2;
  const width: number = Math.floor(SIZE / (columns * pad)) * pad;
  const height: number = Math.floor(SIZE / (rows * pad)) * pad;
  return {
    pad,
    tiles: Array.from(
      { length: count },
      (_: unknown, i: number): IHumanHairTile => ({
        x: i % columns * width + pad,
        y: Math.floor(i / columns) * height + pad,
        width: width - 2 * pad,
        height: height - 2 * pad,
      }),
    ),
  };
}

/** One number from zero to one for each whole number. */
function hash(value: number): number {
  let v: number = value | 0;
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d);
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}

/** Grey of a texel by the shade, the tone and the depth of its hairs, each from zero to one. */
function greyAt(shade: number, tone: number, depth: number): number {
  return (229 +
    0.27 * (255 * shade -
    128) +
    0.38 * (255 * tone -
    128) +
    0.08 * (255 * depth -
    128)) /
    255;
}

/** Grey of a texel without hair. */
const BARE: number = greyAt(0.5, 0.5, 0.5);

/** Edge of the pictures, texels. */
const SIZE: number = 2048;

/** Numbers of one texel while it is drawn. */
const CELL: number = 10;

/** Optical width of one hair of the portrait, metres. */
const DIAMETER: number = 0.000155;

/** Hairs of the source's fullest cut, for which that width stands. */
const FULL: number = 20_000;

/** Greatest opacity of one strip. */
const MOST: number = 0.62;

/** Share of a strip over which it comes in at its root, and that way on the source's long hair, metres. */
const ENTRY: number = 0.047;
const ROOT: number = 0.0141;

/** Optical depth of a strip over its coverage at a full cut. */
const DEPTH: number = 0.55 + 0.83;
