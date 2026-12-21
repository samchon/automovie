import type {
  AutoMovieHumanHairColor,
  IAutoMovieColor,
  IAutoMovieEncodePng,
} from "@automovie/interface";

import { HUMAN_HAIR_CARD } from "./HUMAN_HAIR_CARD";
import { HUMAN_HAIR_MIXTURES } from "./HUMAN_HAIR_MIXTURES";
import type { IHumanCardStrand } from "./IHumanCardStrand";
import type { IHumanHairMixture } from "./IHumanHairMixture";
import { encodeLinearChannel } from "./encodeLinearChannel";
import { humanHairTint } from "./humanHairTint";
import { listHumanCardStrands } from "./listHumanCardStrands";
import { shareHumanWhiteHair } from "./shareHumanWhiteHair";

/**
 * Paint the strands of one hair card into a colour and a normal image.
 *
 * Ported from `rasterize_tile` and `dilate_tile` in any-hair's
 * native/src/card_geometry.cpp at 9279ff132f (Apache-2.0, Copyright 2026 DSH
 * Studio). Six samples per pixel composite coverage over the strands, while
 * shade and normal come from the foremost strand. Pixels below alpha 12 of 255
 * take the colour and normal of their nearest strand, so filtering at an edge
 * meets no foreign colour.
 *
 * Row zero is the root, and positive green follows the rows, as in every image
 * this package bakes. In gray hair a strand is white when its own draw falls
 * below the person's white share, and a pigmented strand varies in brightness,
 * the rules of CharBaby that `listHumanCardStrands` names. Every other colour
 * paints white strands for the material to tint.
 *
 * @param color Hair colour whose mixture is painted. White strands by default.
 * @param seed Appearance seed that draws a mixture's white share.
 */
export function bakeHumanHairCard(
  color?: AutoMovieHumanHairColor,
  seed: number = 0,
): { readonly color: IAutoMovieEncodePng.IProps; readonly normal: IAutoMovieEncodePng.IProps } {
  const { width, height, gutter }: typeof HUMAN_HAIR_CARD = HUMAN_HAIR_CARD;
  const columns: number = width - 2 * gutter;
  const rows: number = height - 2 * gutter;
  const across: number = ACROSS * columns;
  const mixture: IHumanHairMixture | undefined = color === undefined
    ? undefined
    : HUMAN_HAIR_MIXTURES[color];
  const share: number = mixture === undefined
    ? 1
    : shareHumanWhiteHair(mixture, seed);
  const [base, white]: number[][] = mixture === undefined
    ? [[1, 1, 1], [1, 1, 1]]
    : [mixture.base, mixture.white].map((dye: AutoMovieHumanHairColor): number[] => {
        const { r, g, b }: IAutoMovieColor = humanHairTint(dye);
        return [r, g, b];
      });
  const strands: IHumanCardStrand[] = listHumanCardStrands();
  const paint: Uint8Array = new Uint8Array(4 * width * height);
  const normal: Uint8Array = new Uint8Array(3 * width * height);
  // Alpha, cover, the dyed shade and the unit normal of each sample in a row.
  const samples: Float64Array = new Float64Array(FIELDS * across * ALONG);
  const sum: Float64Array = new Float64Array(FIELDS);
  for (let y: number = 0; y < rows; ++y) {
    samples.fill(0);
    for (let k: number = 0; k < ALONG; ++k) {
      const v: number = (y + (k + 0.5) / ALONG) / rows;
      for (const strand of strands) {
        if (v < strand.root || v > strand.tip) continue;
        const along: number = (v - strand.root) / (strand.tip - strand.root);
        const phase: number = strand.phase + strand.wave * v;
        const centre: number = strand.offset + (strand.target - strand.offset) * ramp(0.8 * along) +
          strand.amplitude * Math.sin(phase) * Math.sin(Math.PI * v);
        const radius: number = strand.width * (0.64 + 0.36 * ramp(along / 0.16)) *
          (1 + (0.09 - 1) * ramp((along - 0.61) / 0.39));
        const opacity: number = ramp(along / 0.064) * ramp((1 - along) / HUMAN_HAIR_CARD.fade);
        const slope: number = (strand.target - strand.offset) * (3.84 * along * (1 - 0.8 * along)) /
          (strand.tip - strand.root) + strand.amplitude * (
          strand.wave * Math.cos(phase) * Math.sin(Math.PI * v) +
          Math.PI * Math.sin(phase) * Math.cos(Math.PI * v));
        const pigmented: boolean = strand.pigment >= share;
        const dye: number[] = pigmented ? base! : white!;
        const tone: number = pigmented ? strand.tone : 1;
        const first: number = clamp(Math.ceil((centre - radius) * across - 0.5), across);
        const end: number = clamp(Math.floor((centre + radius) * across - 0.5) + 1, across);
        for (let j: number = first; j < end; ++j) {
          const offset: number = ((j + 0.5) / across - centre) / radius;
          const alpha: number = opacity * ramp((1 - Math.abs(offset)) * 4.8);
          if (alpha <= 0) continue;
          const at: number = FIELDS * (k * across + j);
          samples[at]! += alpha * (1 - samples[at]!);
          if (alpha < 0.1 * samples[at + 1]!) continue;
          const shade: number = tone * strand.shade * (0.78 + 0.22 * (1 - offset * offset)) *
            (0.77 + 0.23 * ramp(2.2 * along));
          const nx: number = 0.78 * offset;
          const ny: number = -nx * slope * columns / rows;
          const nz: number = Math.sqrt(1 - nx * nx);
          const size: number = Math.hypot(nx, ny, nz);
          samples[at + 1] = alpha;
          for (let c: number = 0; c < 3; ++c)
            samples[at + 2 + c] = shade * dye[c]!;
          samples[at + 5] = nx / size;
          samples[at + 6] = ny / size;
          samples[at + 7] = nz / size;
        }
      }
    }
    for (let x: number = 0; x < columns; ++x) {
      sum.fill(0);
      for (let k: number = 0; k < ALONG; ++k)
        for (let j: number = 0; j < ACROSS; ++j) {
          const at: number = FIELDS * (k * across + ACROSS * x + j);
          const cover: number = samples[at + 1]!;
          sum[0]! += samples[at]!;
          sum[1]! += cover;
          for (let f: number = 2; f < FIELDS; ++f)
            sum[f]! += cover * samples[at + f]!;
        }
      const pixel: number = (y + gutter) * width + x + gutter;
      paint[4 * pixel + 3] = byte(sum[0]! / (ACROSS * ALONG));
      if (sum[1]! <= 0) continue;
      for (let c: number = 0; c < 3; ++c)
        paint[4 * pixel + c] = byte(encodeLinearChannel(sum[2 + c]! / sum[1]!));
      const size: number = Math.hypot(sum[5]!, sum[6]!, sum[7]!);
      normal[3 * pixel] = byte(0.5 + 0.5 * sum[5]! / size);
      normal[3 * pixel + 1] = byte(0.5 + 0.5 * sum[6]! / size);
      normal[3 * pixel + 2] = byte(0.5 + 0.5 * sum[7]! / size);
    }
  }
  dilate(paint, normal, width, height);
  return {
    color: { width, height, channels: 4, pixels: paint },
    normal: { width, height, channels: 3, pixels: normal },
  };
}

/** Samples of a pixel across and along the card. */
const ACROSS: number = 3;
const ALONG: number = 2;

const FIELDS: number = 8;

/** Give every faint pixel the colour and normal of its nearest strand pixel. */
function dilate(
  color: Uint8Array,
  normal: Uint8Array,
  width: number,
  height: number,
): void {
  const total: number = width * height;
  const source: Int32Array = new Int32Array(total).fill(-1);
  const queue: Int32Array = new Int32Array(total);
  let tail: number = 0;
  for (let i: number = 0; i < total; ++i)
    if (color[4 * i + 3]! >= 12) {
      source[i] = i;
      queue[tail++] = i;
    }
  for (let head: number = 0; head < tail; ++head) {
    const i: number = queue[head]!;
    const x: number = i % width;
    if (x > 0 && source[i - 1] === -1) {
      source[i - 1] = source[i]!;
      queue[tail++] = i - 1;
    }
    if (x + 1 < width && source[i + 1] === -1) {
      source[i + 1] = source[i]!;
      queue[tail++] = i + 1;
    }
    if (i >= width && source[i - width] === -1) {
      source[i - width] = source[i]!;
      queue[tail++] = i - width;
    }
    if (i + width < total && source[i + width] === -1) {
      source[i + width] = source[i]!;
      queue[tail++] = i + width;
    }
  }
  for (let i: number = 0; i < total; ++i) {
    if (color[4 * i + 3]! >= 12) continue;
    const donor: number = source[i]!;
    for (let c: number = 0; c < 3; ++c) {
      color[4 * i + c] = color[4 * donor + c]!;
      normal[3 * i + c] = normal[3 * donor + c]!;
    }
  }
}

function ramp(value: number): number {
  const x: number = Math.min(1, Math.max(0, value));
  return x * x * (3 - 2 * x);
}

function clamp(value: number, most: number): number {
  return Math.min(most, Math.max(0, value));
}

function byte(value: number): number {
  return Math.round(255 * Math.min(1, Math.max(0, value)));
}
