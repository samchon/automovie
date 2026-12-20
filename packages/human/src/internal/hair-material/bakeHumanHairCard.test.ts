import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieHumanHairColor,
  IAutoMovieColor,
  IAutoMovieEncodePng,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_HAIR_CARD } from "./HUMAN_HAIR_CARD";
import { HUMAN_HAIR_MIXTURES } from "./HUMAN_HAIR_MIXTURES";
import { HUMAN_HAIR_SWATCHES } from "./HUMAN_HAIR_SWATCHES";
import type { IHumanCardStrand } from "./IHumanCardStrand";
import type { IHumanHairMixture } from "./IHumanHairMixture";
import { bakeHumanHairCard } from "./bakeHumanHairCard";
import { humanHairTint } from "./humanHairTint";
import { listHumanCardStrands } from "./listHumanCardStrands";
import { shareHumanWhiteHair } from "./shareHumanWhiteHair";

const { width, height, gutter }: typeof HUMAN_HAIR_CARD = HUMAN_HAIR_CARD;

/** Mean alpha of the rows between two shares of the strands' length. */
function cover(image: IAutoMovieEncodePng.IProps, from: number, to: number): number {
  const rows: number = height - 2 * gutter;
  let sum: number = 0;
  let count: number = 0;
  for (let y: number = gutter + Math.ceil(from * rows); y < gutter + to * rows; ++y)
    for (let x: number = gutter; x < width - gutter; ++x) {
      sum += image.pixels[4 * (y * width + x) + 3]! / 255;
      ++count;
    }
  return sum / count;
}

/** Linear light of one sRGB byte. */
function linear(byte: number): number {
  const value: number = byte / 255;
  return value <= 0.04045 ? value / 12.92 : AutoMovieGeometryMath.pow((value + 0.055) / 1.055, 2.4);
}

test("a card's strands thin toward the tip inside a transparent border that carries their colour", (): void => {
  const { color, normal }: ReturnType<typeof bakeHumanHairCard> = bakeHumanHairCard();
  assert.deepEqual(bakeHumanHairCard(), { color, normal });
  assert.deepEqual([color.width, color.height, color.channels], [width, height, 4]);
  assert.deepEqual([normal.width, normal.height, normal.channels], [width, height, 3]);
  for (let y: number = 0; y < height; ++y)
    for (let x: number = 0; x < width; ++x) {
      const i: number = y * width + x;
      const [r, g, b, alpha]: number[] = Array.from(color.pixels.subarray(4 * i, 4 * i + 4));
      if (x < gutter || x >= width - gutter || y < gutter || y >= height - gutter) assert.equal(alpha, 0);
      // White strands stay neutral, and no texel filters toward black.
      assert.ok(r === g && g === b && r! > 0);
      const [nx, ny, nz]: number[] = [0, 1, 2].map(
        (c: number): number => 2 * normal.pixels[3 * i + c]! / 255 - 1,
      );
      // Half a byte on each axis moves a unit vector by at most sqrt(3) / 255.
      assert.ok(nz! > 0 && Math.abs(Math.hypot(nx!, ny!, nz!) - 1) <= Math.sqrt(3) / 255 + 1e-12);
    }
  // Strands start within the first tenth and lose their width and opacity
  // toward their ends, so the card has an open tip instead of a cut edge.
  assert.ok(cover(color, 0.2, 0.6) > cover(color, 0.8, 0.9));
  assert.ok(cover(color, 0.8, 0.9) > cover(color, 0.97, 1));
  assert.ok(cover(color, 0.97, 1) < 0.2 * cover(color, 0.2, 0.6));
});

test("a mixture whitens its share of whole strands and leaves their shape alone", (): void => {
  const white: ReturnType<typeof bakeHumanHairCard> = bakeHumanHairCard("white");
  const gray: ReturnType<typeof bakeHumanHairCard> = bakeHumanHairCard("gray");
  assert.deepEqual(white, bakeHumanHairCard());
  assert.deepEqual(gray.normal, white.normal);
  for (let i: number = 3; i < white.color.pixels.length; i += 4)
    assert.equal(gray.color.pixels[i], white.color.pixels[i]);
  // Every strand pixel keeps one fibre's hue, so no two strands blend into a
  // third colour. A pixel that two strands share lies between the two hues.
  const hues: number[] = (["darkBrown", "white"] as const).map((color: AutoMovieHumanHairColor): number => {
    const { r, b }: IAutoMovieColor = humanHairTint(color);
    return b / r;
  });
  const low: number = Math.min(...hues);
  const high: number = Math.max(...hues);
  let area: number = 0;
  let pure: number = 0;
  for (let i: number = 0; i < gray.color.pixels.length; i += 4) {
    const [r, , b, alpha]: number[] = Array.from(gray.color.pixels.subarray(i, i + 4));
    if (alpha! < 12) continue;
    area += alpha!;
    // Bytes of at least 40 resolve the ratio of two linear channels to 0.06.
    if (r! < 40) continue;
    const hue: number = linear(b!) / linear(r!);
    assert.ok(hue >= low - 0.06 && hue <= high + 0.06);
    if (Math.min(hue - low, high - hue) <= 0.06) pure += alpha!;
  }
  assert.ok(pure > 0.5 * area);
});

test("a person keeps one white share, drawn from the sourced range", (): void => {
  const gray: IHumanHairMixture = HUMAN_HAIR_MIXTURES.gray!;
  const strands: IHumanCardStrand[] = listHumanCardStrands();
  const shares: number[] = Array.from({ length: 400 }, (_: unknown, seed: number): number =>
    shareHumanWhiteHair(gray, seed));
  for (const [seed, share] of shares.entries()) {
    assert.equal(shareHumanWhiteHair(gray, seed), share);
    assert.ok(share >= gray.least && share < gray.most);
    // Independent draws hold the share within four binomial deviations.
    const whitened: number = strands.filter(
      (strand: IHumanCardStrand): boolean => strand.pigment < share,
    ).length;
    assert.ok(Math.abs(whitened / strands.length - share) <=
      4 * Math.sqrt(share * (1 - share) / strands.length));
  }
  // The mean of 400 uniform draws lies within four standard errors of the middle.
  const mean: number = shares.reduce((sum: number, share: number): number => sum + share, 0) / shares.length;
  assert.ok(Math.abs(mean - (gray.least + gray.most) / 2) <=
    4 * (gray.most - gray.least) / Math.sqrt(12 * shares.length));
  assert.notDeepEqual(bakeHumanHairCard("gray", 1).color.pixels, bakeHumanHairCard("gray", 2).color.pixels);
  assert.deepEqual(bakeHumanHairCard("brown", 1), bakeHumanHairCard("brown", 2));
});

test("each pigmented strand varies in brightness about its colour", (): void => {
  const tones: number[] = listHumanCardStrands().map((strand: IHumanCardStrand): number => strand.tone);
  assert.ok(Math.min(...tones) >= 0.86 && Math.max(...tones) < 1.14);
  const mean: number = tones.reduce((sum: number, tone: number): number => sum + tone, 0) / tones.length;
  assert.ok(Math.abs(mean - 1) <= 4 * 0.28 / Math.sqrt(12 * tones.length));
});

test("one swatch shows a mixture as the linear mean of its strands at the mean share", (): void => {
  for (const [color, mixture] of Object.entries(HUMAN_HAIR_MIXTURES) as [AutoMovieHumanHairColor, IHumanHairMixture][]) {
    const base: IAutoMovieColor = humanHairTint(mixture.base);
    const white: IAutoMovieColor = humanHairTint(mixture.white);
    (["r", "g", "b"] as const).forEach((channel: "r" | "g" | "b", k: number): void => {
      const share: number = (mixture.least + mixture.most) / 2;
      const mean: number = share * white[channel] + (1 - share) * base[channel];
      const byte: number = parseInt(HUMAN_HAIR_SWATCHES[color].slice(1 + 2 * k, 3 + 2 * k), 16);
      // The swatch is the nearest display byte.
      assert.ok(Math.abs(255 * (1.055 * AutoMovieGeometryMath.pow(mean, 1 / 2.4) - 0.055) - byte) <= 0.5 + 1e-3);
    });
  }
});
