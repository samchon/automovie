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
  const strandCount: number = strands.length;
  const strandInvSpan: Float64Array = new Float64Array(strandCount);
  const strandDelta: Float64Array = new Float64Array(strandCount);
  const strandDyeR: Float64Array = new Float64Array(strandCount);
  const strandDyeG: Float64Array = new Float64Array(strandCount);
  const strandDyeB: Float64Array = new Float64Array(strandCount);
  const strandToneShade: Float64Array = new Float64Array(strandCount);
  const baseR: number = base![0]!;
  const baseG: number = base![1]!;
  const baseB: number = base![2]!;
  const whiteR: number = white![0]!;
  const whiteG: number = white![1]!;
  const whiteB: number = white![2]!;
  for (let s: number = 0; s < strandCount; ++s) {
    const strand: IHumanCardStrand = strands[s]!;
    strandInvSpan[s] = 1 / (strand.tip - strand.root);
    strandDelta[s] = strand.target - strand.offset;
    const pigmented: boolean = strand.pigment >= share;
    strandDyeR[s] = pigmented ? baseR : whiteR;
    strandDyeG[s] = pigmented ? baseG : whiteG;
    strandDyeB[s] = pigmented ? baseB : whiteB;
    strandToneShade[s] = (pigmented ? strand.tone : 1) * strand.shade;
  }
  const paint: Uint8Array = new Uint8Array(4 * width * height);
  const normal: Uint8Array = new Uint8Array(3 * width * height);
  // Alpha, cover, the dyed shade and the unit normal of each sample in a row.
  const samples: Float64Array = new Float64Array(FIELDS * across * ALONG);
  const aspect: number = columns / rows;
  const fade: number = HUMAN_HAIR_CARD.fade;
  for (let y: number = 0; y < rows; ++y) {
    samples.fill(0);
    for (let k: number = 0; k < ALONG; ++k) {
      const v: number = (y + (k + 0.5) / ALONG) / rows;
      const sinPiV: number = Math.sin(Math.PI * v);
      const cosPiV: number = Math.cos(Math.PI * v);
      const rowOffset: number = k * across;
      for (let s: number = 0; s < strandCount; ++s) {
        const strand: IHumanCardStrand = strands[s]!;
        if (v < strand.root || v > strand.tip) continue;
        const invSpan: number = strandInvSpan[s]!;
        const deltaOffset: number = strandDelta[s]!;
        const along: number = (v - strand.root) * invSpan;
        const phase: number = strand.phase + strand.wave * v;
        const sinPhase: number = Math.sin(phase);
        const cosPhase: number = Math.cos(phase);
        const centre: number = strand.offset + deltaOffset * ramp(0.8 * along) +
          strand.amplitude * sinPhase * sinPiV;
        const radius: number = strand.width * (0.64 + 0.36 * ramp(along / 0.16)) *
          (1 + (0.09 - 1) * ramp((along - 0.61) / 0.39));
        const opacity: number = ramp(along / 0.064) * ramp((1 - along) / fade);
        const slope: number = deltaOffset * (3.84 * along * (1 - 0.8 * along)) *
          invSpan + strand.amplitude * (
          strand.wave * cosPhase * sinPiV +
          Math.PI * sinPhase * cosPiV);
        const dyeR: number = strandDyeR[s]!;
        const dyeG: number = strandDyeG[s]!;
        const dyeB: number = strandDyeB[s]!;
        const alongShade: number = strandToneShade[s]! * (0.77 + 0.23 * ramp(2.2 * along));
        const first: number = clamp(Math.ceil((centre - radius) * across - 0.5), across);
        const end: number = clamp(Math.floor((centre + radius) * across - 0.5) + 1, across);
        const slopeAspect: number = slope * aspect;
        for (let j: number = first; j < end; ++j) {
          const offset: number = ((j + 0.5) / across - centre) / radius;
          const alpha: number = opacity * ramp((1 - Math.abs(offset)) * 4.8);
          if (alpha <= 0) continue;
          const at: number = FIELDS * (rowOffset + j);
          samples[at]! += alpha * (1 - samples[at]!);
          if (alpha < 0.1 * samples[at + 1]!) continue;
          const shade: number = alongShade * (0.78 + 0.22 * (1 - offset * offset));
          const nx: number = 0.78 * offset;
          const ny: number = -nx * slopeAspect;
          const nz: number = Math.sqrt(1 - nx * nx);
          const size: number = Math.hypot(nx, ny, nz);
          samples[at + 1] = alpha;
          samples[at + 2] = shade * dyeR;
          samples[at + 3] = shade * dyeG;
          samples[at + 4] = shade * dyeB;
          samples[at + 5] = nx / size;
          samples[at + 6] = ny / size;
          samples[at + 7] = nz / size;
        }
      }
    }
    const rowPixel: number = (y + gutter) * width + gutter;
    for (let x: number = 0; x < columns; ++x) {
      let s0: number = 0;
      let s1: number = 0;
      let s2: number = 0;
      let s3: number = 0;
      let s4: number = 0;
      let s5: number = 0;
      let s6: number = 0;
      let s7: number = 0;
      for (let k: number = 0; k < ALONG; ++k) {
        let at: number = FIELDS * (k * across + ACROSS * x);
        for (let j: number = 0; j < ACROSS; ++j, at += FIELDS) {
          const cover: number = samples[at + 1]!;
          s0 += samples[at]!;
          s1 += cover;
          s2 += cover * samples[at + 2]!;
          s3 += cover * samples[at + 3]!;
          s4 += cover * samples[at + 4]!;
          s5 += cover * samples[at + 5]!;
          s6 += cover * samples[at + 6]!;
          s7 += cover * samples[at + 7]!;
        }
      }
      const pixel: number = rowPixel + x;
      const p4: number = 4 * pixel;
      paint[p4 + 3] = byte(s0 / (ACROSS * ALONG));
      if (s1 <= 0) continue;
      paint[p4] = byte(encodeLinearChannel(s2 / s1));
      paint[p4 + 1] = byte(encodeLinearChannel(s3 / s1));
      paint[p4 + 2] = byte(encodeLinearChannel(s4 / s1));
      const size: number = Math.hypot(s5, s6, s7);
      const p3: number = 3 * pixel;
      normal[p3] = byte(0.5 + 0.5 * s5 / size);
      normal[p3 + 1] = byte(0.5 + 0.5 * s6 / size);
      normal[p3 + 2] = byte(0.5 + 0.5 * s7 / size);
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
    const p4: number = 4 * i;
    if (color[p4 + 3]! >= 12) continue;
    const donor: number = source[i]!;
    const d4: number = 4 * donor;
    const p3: number = 3 * i;
    const d3: number = 3 * donor;
    color[p4] = color[d4]!;
    color[p4 + 1] = color[d4 + 1]!;
    color[p4 + 2] = color[d4 + 2]!;
    normal[p3] = normal[d3]!;
    normal[p3 + 1] = normal[d3 + 1]!;
    normal[p3 + 2] = normal[d3 + 2]!;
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
