import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import type { IHumanSkinMarks } from "../skin-marks/IHumanSkinMarks";
import type { IHumanLipTexels } from "./IHumanLipTexels";
import type { IHumanNailTexels } from "./IHumanNailTexels";
import type { IHumanPoreTexels } from "./IHumanPoreTexels";
import type { IHumanSkinHeadroom } from "./IHumanSkinHeadroom";
import type { IHumanSkinMarkTint } from "./IHumanSkinMarkTint";
import { HUMAN_LIP_EXTINCTION } from "./HUMAN_LIP_EXTINCTION";
import { HUMAN_LIP_FOLD } from "./HUMAN_LIP_FOLD";
import { HUMAN_LIP_REFLECTANCE } from "./HUMAN_LIP_REFLECTANCE";
import { HUMAN_SKIN_HOLLOW_EXTINCTION } from "./HUMAN_SKIN_HOLLOW_EXTINCTION";
import { encodeHumanSrgb } from "./encodeHumanSrgb";

/**
 * Bake the vermilion, the nails, the seeded marks and the shade of the pores into an image that
 * multiplies the skin's own colour.
 *
 * Bare skin is white. A mark lerps from white to its ratio by its filtered
 * coverage in linear light, the vermilion by its share, and overlapping fields
 * multiply. The furrows of the lips are deeper coloured, and the fold between the lips
 * takes light from it. Pores darken it by their depth, and skin between them that would
 * turn lighter than its own colour keeps it. Bytes are sRGB. Marks that lighten
 * the skin need a headroom, and the whole image is divided by it.
 *
 * @param unwrap The image layout.
 * @param owners Triangle per texel.
 * @param marks Marks prepared on the same triangles.
 * @param tints Colour of a full mark of each field over the skin it lies on.
 * @param lip The vermilion on the same triangles, or null for none.
 * @param pores The hollows on the same triangles, or null for none.
 * @param headroom Rise of the base under the image, or null for none.
 * @param nails The colour of the nails on the same triangles, or null for none.
 * @returns RGB bytes in row order.
 */
export function bakeHumanSkinMarks(
  unwrap: IHumanSkinUnwrap,
  owners: Int32Array,
  marks: Pick<IHumanSkinMarks, "sample"> & Partial<Pick<IHumanSkinMarks, "hasMarks">>,
  tints: readonly IHumanSkinMarkTint[],
  lip: IHumanLipTexels | null = null,
  pores: IHumanPoreTexels | null = null,
  headroom: IHumanSkinHeadroom | null = null,
  nails: IHumanNailTexels | null = null,
): Uint8Array {
  const { size, indices, uvs }: IHumanSkinUnwrap = unwrap;
  const pixels: Uint8Array = new Uint8Array(3 * owners.length).fill(255);
  if (headroom !== null) {
    const bare: number[] = headroom.full.map((rise: number): number => encodeHumanSrgb(1 / rise));
    for (let i: number = 0; i < pixels.length; ++i) pixels[i] = bare[i % 3]!;
  }
  const count: number = tints.length;
  const cover: Float64Array = new Float64Array(count);
  // What a full mark takes from each channel; below zero, what it adds.
  const taken: Float64Array = Float64Array.from(
    tints.flatMap(({ ratio }: IHumanSkinMarkTint): readonly number[] => ratio), (ratio: number): number => 1 - ratio,
  );
  const weights: [number, number, number] = [0, 0, 0];
  const rise: [number, number, number] = [1, 1, 1];
  const local: [number, number, number] = [1, 1, 1];
  const { upper: above, lower: below }: typeof HUMAN_LIP_REFLECTANCE = HUMAN_LIP_REFLECTANCE;
  const hasMarks: ((triangle: number) => boolean) | undefined = marks.hasMarks;
  let lastT: number = -1;
  let lastMarked: boolean = false;
  let lastLipped: boolean = false;
  let lastPored: boolean = false;
  let lastNailed: boolean = false;
  const [hollow0, hollow1, hollow2]: readonly number[] = HUMAN_SKIN_HOLLOW_EXTINCTION;
  let u0: number = 0;
  let v0: number = 0;
  let ux: number = 0;
  let uy: number = 0;
  let vx: number = 0;
  let vy: number = 0;
  let area: number = 1;
  for (let y: number = 0, i: number = 0; y < size; ++y) {
    const vTex: number = (y + 0.5) / size;
    for (let x: number = 0; x < size; ++x, ++i) {
      const t: number = owners[i]!;
      if (t < 0) continue;
      if (t !== lastT) {
        lastT = t;
        lastMarked = hasMarks === undefined || hasMarks(t);
        lastLipped = lip !== null && lip.triangles[t] === 1;
        lastPored = pores !== null && pores.triangles[t] === 1;
        lastNailed = nails !== null && nails.triangles[t] === 1;
        if (lastMarked || lastLipped || lastPored || lastNailed || headroom !== null) {
          const tri: number = 3 * t;
          const a: number = 2 * indices[tri]!;
          const b: number = 2 * indices[tri + 1]!;
          const c: number = 2 * indices[tri + 2]!;
          u0 = uvs[a]!;
          v0 = uvs[a + 1]!;
          ux = uvs[b]! - u0;
          uy = uvs[b + 1]! - v0;
          vx = uvs[c]! - u0;
          vy = uvs[c + 1]! - v0;
          area = ux * vy - uy * vx;
        }
      }
      if (!lastMarked && !lastLipped && !lastPored && !lastNailed && headroom === null) continue;
      const px: number = (x + 0.5) / size - u0;
      const py: number = vTex - v0;
      const w1: number = (px * vy - py * vx) / area;
      const w2: number = (ux * py - uy * px) / area;
      const w0: number = 1 - w1 - w2;
      let red0: number = 1;
      let green0: number = 1;
      let blue0: number = 1;
      let touched: boolean = headroom !== null;
      weights[0] = w0;
      weights[1] = w1;
      weights[2] = w2;
      if (lastMarked) {
        marks.sample(t, w0, w1, w2, cover);
        for (let f: number = 0; f < count; ++f) {
          const share: number = cover[f]!;
          if (share === 0) continue;
          touched = true;
          const region: IHumanSkinMarkTint["local"] = tints[f]!.local;
          if (region !== null && region.triangles[t] === 1) {
            region.read(t, weights, local);
            red0 *= 1 - share * (1 - local[0]);
            green0 *= 1 - share * (1 - local[1]);
            blue0 *= 1 - share * (1 - local[2]);
            continue;
          }
          red0 *= 1 - share * taken[3 * f]!;
          green0 *= 1 - share * taken[3 * f + 1]!;
          blue0 *= 1 - share * taken[3 * f + 2]!;
        }
      }
      if (lastNailed) {
        nails!.read(t, weights, local);
        touched = true;
        red0 *= local[0];
        green0 *= local[1];
        blue0 *= local[2];
      }
      const red: number = lastLipped ? lip!.weigh(t, weights) : 0;
      const fold: number = lastLipped ? lip!.fold(t, weights) : 0;
      const [top, , pigment]: readonly [number, number, number] = red > 0 ? lip!.detail(t, weights) : BARE;
      const lips = (c: 0 | 1 | 2): number =>
        (1 - red * (1 - below[c] - top * (above[c] - below[c]))) * Math.exp(-red * pigment * HUMAN_LIP_EXTINCTION[c]);
      const deep: number = lastPored ? pores!.depth(t, weights, red) : 0;
      if (!touched && red === 0 && fold === 0 && deep <= 0) continue;
      if (headroom !== null) headroom.read(t, weights, rise);
      const base: number = 3 * i;
      pixels[base] = encodeHumanSrgb(
        red0 * lips(0) * (1 - fold * HUMAN_LIP_FOLD[0]) * Math.exp(-deep * hollow0!) / rise[0],
      );
      pixels[base + 1] = encodeHumanSrgb(
        green0 * lips(1) * (1 - fold * HUMAN_LIP_FOLD[1]) * Math.exp(-deep * hollow1!) / rise[1],
      );
      pixels[base + 2] = encodeHumanSrgb(
        blue0 * lips(2) * (1 - fold * HUMAN_LIP_FOLD[2]) * Math.exp(-deep * hollow2!) / rise[2],
      );
    }
  }
  return pixels;
}

const BARE: readonly [number, number, number] = [0, 0, 0];
