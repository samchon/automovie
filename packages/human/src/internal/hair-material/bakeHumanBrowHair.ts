import { AutoMovieGeometryRandom } from "@automovie/geometry";
import type {
  AutoMovieHumanHairColor,
  IAutoMovieEncodePng,
} from "@automovie/interface";

import { HUMAN_BROW_STRIP } from "../brow-appearance/HUMAN_BROW_STRIP";
import { encodeHumanSrgb } from "../skin-appearance/encodeHumanSrgb";
import { smoothHumanRelief } from "../skin-relief/smoothHumanRelief";
import { HUMAN_BROW_ATLAS } from "./HUMAN_BROW_ATLAS";
import { HUMAN_HAIR_MIXTURES } from "./HUMAN_HAIR_MIXTURES";
import { HUMAN_HAIR_SWATCHES } from "./HUMAN_HAIR_SWATCHES";
import type { IHumanBrowHair } from "./IHumanBrowHair";
import type { IHumanHairDraws } from "./IHumanHairDraws";
import type { IHumanHairMixture } from "./IHumanHairMixture";
import { coverHumanBrowHairs } from "./coverHumanBrowHairs";
import { createHumanHairDraws } from "./createHumanHairDraws";
import { decodeSrgbChannel } from "./decodeSrgbChannel";
import { shareHumanWhiteHair } from "./shareHumanWhiteHair";
import { sweepHumanBrowHair } from "./sweepHumanBrowHair";

/**
 * Paint the hairs of one brow into the image its strips show.
 *
 * Ported from `brow_atlas` and `_resolve` in CharBaby's blender/brow_atlas.py at
 * 047e164d (MIT, Copyright (c) 2026 charbaby contributors), which draws 352
 * candidate hairs per strip and keeps more of them in a denser brow.
 *
 * The source measures depth, scatter and density from a photo. No photo exists
 * here, so depth and scatter take the one complete profile the source states,
 * in tests/unit/test_brow_atlas.py, and the authored density holds along the
 * brow past its head. Its stray grey hairs come from the photo's scatter too. Here only
 * gray hair has them, in the white share drawn for its person.
 *
 * Unlike the source, the empty rows between bands also hold the pigment, so
 * filtering across a band's edge meets no black.
 *
 * @param side The wearer's side, whose hairs differ from the other's.
 * @param color Authored colour.
 * @param density Authored density.
 * @param seed Appearance seed that draws gray hair's white share.
 */
export function bakeHumanBrowHair(
  side: "left" | "right",
  color: AutoMovieHumanHairColor,
  density: number,
  seed: number = 0,
): IAutoMovieEncodePng.IProps {
  const { width, height, band, pad }: typeof HUMAN_BROW_ATLAS = HUMAN_BROW_ATLAS;
  const { layers }: typeof HUMAN_BROW_STRIP = HUMAN_BROW_STRIP;
  const mixture: IHumanHairMixture | undefined = HUMAN_HAIR_MIXTURES[color];
  const pigment: Rgb = swatch(mixture?.base ?? color);
  const white: Rgb = swatch(mixture?.white ?? color);
  const share: number = mixture === undefined ? 0 : shareHumanWhiteHair(mixture, seed);
  const variation: number = Math.min(1.35, Math.max(0.18, 0.12 + 16 * SCATTER));

  const image: Float64Array = new Float64Array(8 * width * height);
  const ground: Rgb = linear(pigment);
  const g0: number = ground[0];
  const g1: number = ground[1];
  const g2: number = ground[2];
  for (let p: number = 0; p < image.length; p += 4) {
    image[p] = g0;
    image[p + 1] = g1;
    image[p + 2] = g2;
  }
  const rows: number = band - 2 * pad;
  for (let layer: number = 0; layer < layers; ++layer) {
    const draws: IHumanHairDraws = createHumanHairDraws(
      AutoMovieGeometryRandom.deriveSeed("human.brow", side, String(layer)),
    );
    const level: number = layer / (layers - 1);
    const retain: number = (0.4 + 0.41 * density + 0.31 * DEPTH) *
      (0.91 + 0.09 * Math.sin(level * Math.PI)) * (layer === layers - 1 ? 0.8 : 1);
    const hairs: IHumanBrowHair[] = [];
    for (let i: number = 0; i < CANDIDATES; ++i) {
      // Every candidate takes its draws, so density keeps the same hairs.
      const u: number = (i + draws.uniform(-0.7, 1.7)) / CANDIDATES;
      const head: number = smoothHumanRelief(0, HEAD, u);
      const kept: boolean = draws.uniform(0, 1) < retain * (0.45 + 0.55 * head) &&
        u > 0.004 && u < 0.97;
      const path: ReturnType<typeof sweepHumanBrowHair> = sweepHumanBrowHair(
        u, level, variation, draws,
      );
      const diameter: number = draws.uniform(0.000052, 0.000096);
      const tone: number = Math.exp(draws.normal(-0.085, 0.12 + 0.052 * variation));
      const unpigmented: boolean = draws.uniform(0, 1) < share;
      const opacity: number = draws.uniform(0.84, 1) *
        Math.min(1, 0.78 + 0.46 * density) * (0.3 + 0.7 * head);
      if (!kept) continue;
      hairs.push({
        points: path.map(([x, y]: readonly [number, number]): [number, number] =>
          [x * (width - 1), y * (rows - 1)]),
        // The strip spans the source's typical 42 mm brow.
        width: diameter * width / 0.042 * (1 + 0.17 * density) * (1 - 0.07 * u * u),
        color: linear(unpigmented
          ? white
          : [pigment[0] * tone, pigment[1] * tone, pigment[2] * tone]),
        opacity,
      });
    }
    const start: number = 4 * width * (layer * band + pad);
    const canvas: Float64Array = image.subarray(start, start + 4 * width * rows);
    coverHumanBrowHairs(canvas, width, hairs);
    for (let y: number = 0; y < rows; ++y) {
      const t: number = y / (rows - 1);
      const fade: number = Math.min(10 * t, 9 * (1 - t), 1);
      for (let x: number = 0; x < width; ++x) canvas[4 * (y * width + x) + 3]! *= fade;
    }
  }

  // Two drawn rows make one, averaged by what each covers.
  const pixels: Uint8Array = new Uint8Array(4 * width * height);
  const groundR: number = encodeHumanSrgb(g0);
  const groundG: number = encodeHumanSrgb(g1);
  const groundB: number = encodeHumanSrgb(g2);
  const rowStride: number = 4 * width;
  for (let y: number = 0; y < height; ++y) {
    const outRow: number = y * rowStride;
    const inRow: number = 2 * y * rowStride;
    for (let x: number = 0; x < width; ++x) {
      const x4: number = 4 * x;
      const out: number = outRow + x4;
      const a: number = inRow + x4;
      const b: number = a + rowStride;
      const p: number = image[a + 3]!;
      const q: number = image[b + 3]!;
      const total: number = p + q;
      if (total > 0) {
        pixels[out] = encodeHumanSrgb((p * image[a]! + q * image[b]!) / total);
        pixels[out + 1] = encodeHumanSrgb((p * image[a + 1]! + q * image[b + 1]!) / total);
        pixels[out + 2] = encodeHumanSrgb((p * image[a + 2]! + q * image[b + 2]!) / total);
        pixels[out + 3] = byte(total / 2);
      } else {
        pixels[out] = groundR;
        pixels[out + 1] = groundG;
        pixels[out + 2] = groundB;
        pixels[out + 3] = 0;
      }
    }
  }
  return { width, height, channels: 4, pixels };
}

type Rgb = [number, number, number];

/** Candidate hairs of one strip. */
const CANDIDATES: number = 352;

/**
 * ESTIMATE: medial share of the brow over which its hairs reach full density and
 * opacity. The source's 5 percent leaves the brow a cut end.
 */
const HEAD: number = 0.18;

/** `depth` of the source's example profile. */
const DEPTH: number = 0.5;

/** `scatter` of the source's example profile. */
const SCATTER: number = 0.018;

/** A colour's sRGB swatch within the source's range for hair. */
function swatch(color: AutoMovieHumanHairColor): Rgb {
  const hex: string = HUMAN_HAIR_SWATCHES[color];
  function channel(at: number): number {
    return Math.min(0.85, Math.max(0.075, parseInt(hex.slice(at, at + 2), 16) / 255));
  }
  return [channel(1), channel(3), channel(5)];
}

function linear([r, g, b]: Rgb): Rgb {
  return [
    decodeSrgbChannel(Math.min(1, r)),
    decodeSrgbChannel(Math.min(1, g)),
    decodeSrgbChannel(Math.min(1, b)),
  ];
}

function byte(value: number): number {
  return Math.round(255 * Math.min(1, Math.max(0, value)));
}
