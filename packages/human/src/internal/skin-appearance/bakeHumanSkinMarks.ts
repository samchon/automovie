import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import type { IHumanSkinMarks } from "../skin-marks/IHumanSkinMarks";
import type { IHumanLipTexels } from "./IHumanLipTexels";
import type { IHumanPoreTexels } from "./IHumanPoreTexels";
import { HUMAN_LIP_REFLECTANCE } from "./HUMAN_LIP_REFLECTANCE";
import { HUMAN_SKIN_HOLLOW_EXTINCTION } from "./HUMAN_SKIN_HOLLOW_EXTINCTION";
import { HUMAN_SKIN_MARK_COLOR } from "./HUMAN_SKIN_MARK_COLOR";
import { encodeHumanSrgb } from "./encodeHumanSrgb";

/**
 * Bake the vermilion, the seeded marks and the shade of the pores into an image that multiplies the skin's
 * own colour.
 *
 * Bare skin is white. A mark lerps from white to its ratio by its filtered
 * coverage in linear light, the vermilion by its share, and overlapping fields
 * multiply. Pores darken it by their depth, and skin between them that would
 * turn lighter than its own colour keeps it. Bytes are sRGB.
 *
 * @param unwrap The image layout.
 * @param owners Triangle per texel.
 * @param marks Marks prepared on the same triangles.
 * @param lip The vermilion on the same triangles, or null for none.
 * @param pores The hollows on the same triangles, or null for none.
 * @returns RGB bytes in row order.
 */
export function bakeHumanSkinMarks(
  unwrap: IHumanSkinUnwrap,
  owners: Int32Array,
  marks: Pick<IHumanSkinMarks, "sample" | "hasMarks">,
  lip: IHumanLipTexels | null = null,
  pores: IHumanPoreTexels | null = null,
): Uint8Array {
  const { size, indices, uvs }: IHumanSkinUnwrap = unwrap;
  const pixels: Uint8Array = new Uint8Array(3 * owners.length).fill(255);
  const cover: [number, number, number] = [0, 0, 0];
  const weights: [number, number, number] = [0, 0, 0];
  const [lip0, lip1, lip2]: number[] = HUMAN_LIP_REFLECTANCE.map((ratio: number): number => 1 - ratio);
  const pigment0: number = 1 - HUMAN_SKIN_MARK_COLOR.pigment[0]!;
  const pigment1: number = 1 - HUMAN_SKIN_MARK_COLOR.pigment[1]!;
  const pigment2: number = 1 - HUMAN_SKIN_MARK_COLOR.pigment[2]!;
  const inflamed0: number = 1 - HUMAN_SKIN_MARK_COLOR.inflamed[0]!;
  const inflamed1: number = 1 - HUMAN_SKIN_MARK_COLOR.inflamed[1]!;
  const inflamed2: number = 1 - HUMAN_SKIN_MARK_COLOR.inflamed[2]!;
  const hasMarks: ((triangle: number) => boolean) | undefined = marks.hasMarks;
  let lastT: number = -1;
  let lastMarked: boolean = false;
  let lastLipped: boolean = false;
  let lastPored: boolean = false;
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
        if (lastMarked || lastLipped || lastPored) {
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
      if (!lastMarked && !lastLipped && !lastPored) continue;
      const px: number = (x + 0.5) / size - u0;
      const py: number = vTex - v0;
      const w1: number = (px * vy - py * vx) / area;
      const w2: number = (ux * py - uy * px) / area;
      const w0: number = 1 - w1 - w2;
      if (lastMarked) marks.sample(t, w0, w1, w2, cover);
      else cover.fill(0);
      const c0: number = cover[0];
      const c1: number = cover[1];
      const c2: number = cover[2];
      weights[0] = w0;
      weights[1] = w1;
      weights[2] = w2;
      const red: number = lastLipped ? lip!.weigh(t, weights) : 0;
      const deep: number = lastPored ? pores!.depth(t, weights, red) : 0;
      if (c0 === 0 && c1 === 0 && c2 === 0 && red === 0 && deep <= 0) continue;
      const base: number = 3 * i;
      pixels[base] = encodeHumanSrgb(
        (1 - c0 * pigment0) * (1 - c1 * pigment0) * (1 - c2 * inflamed0) * (1 - red * lip0!) * Math.exp(-deep * hollow0!),
      );
      pixels[base + 1] = encodeHumanSrgb(
        (1 - c0 * pigment1) * (1 - c1 * pigment1) * (1 - c2 * inflamed1) * (1 - red * lip1!) * Math.exp(-deep * hollow1!),
      );
      pixels[base + 2] = encodeHumanSrgb(
        (1 - c0 * pigment2) * (1 - c1 * pigment2) * (1 - c2 * inflamed2) * (1 - red * lip2!) * Math.exp(-deep * hollow2!),
      );
    }
  }
  return pixels;
}
