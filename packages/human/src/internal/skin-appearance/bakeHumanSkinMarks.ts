import type { IHumanSkinUnwrap } from "../skin-charts/IHumanSkinUnwrap";
import { weighHumanSkinTexel } from "../skin-charts/weighHumanSkinTexel";
import type { IHumanSkinMarks } from "../skin-marks/IHumanSkinMarks";
import { HUMAN_SKIN_MARK_COLOR } from "./HUMAN_SKIN_MARK_COLOR";
import { encodeHumanSrgb } from "./encodeHumanSrgb";

/**
 * Bake seeded marks into an image that multiplies the skin's own colour.
 *
 * Bare skin is white. A mark lerps from white to its ratio by its filtered
 * coverage in linear light, and overlapping fields multiply. Bytes are sRGB.
 *
 * @param unwrap The image layout.
 * @param owners Triangle per texel.
 * @param marks Marks prepared on the same triangles.
 * @returns RGB bytes in row order.
 */
export function bakeHumanSkinMarks(
  unwrap: IHumanSkinUnwrap,
  owners: Int32Array,
  marks: Pick<IHumanSkinMarks, "sample" | "hasMarks">,
): Uint8Array {
  const { size }: IHumanSkinUnwrap = unwrap;
  const pixels: Uint8Array = new Uint8Array(3 * owners.length).fill(255);
  const weights: [number, number, number] = [0, 0, 0];
  const cover: [number, number, number] = [0, 0, 0];
  const pigment0: number = 1 - HUMAN_SKIN_MARK_COLOR.pigment[0]!;
  const pigment1: number = 1 - HUMAN_SKIN_MARK_COLOR.pigment[1]!;
  const pigment2: number = 1 - HUMAN_SKIN_MARK_COLOR.pigment[2]!;
  const inflamed0: number = 1 - HUMAN_SKIN_MARK_COLOR.inflamed[0]!;
  const inflamed1: number = 1 - HUMAN_SKIN_MARK_COLOR.inflamed[1]!;
  const inflamed2: number = 1 - HUMAN_SKIN_MARK_COLOR.inflamed[2]!;
  const hasMarks: ((triangle: number) => boolean) | undefined = marks.hasMarks;
  for (let y: number = 0, i: number = 0; y < size; ++y) {
    for (let x: number = 0; x < size; ++x, ++i) {
      const t: number = owners[i]!;
      if (t < 0 || (hasMarks !== undefined && !hasMarks(t))) continue;
      weighHumanSkinTexel(unwrap, t, x, y, weights);
      marks.sample(t, weights[0], weights[1], weights[2], cover);
      if (cover[0] === 0 && cover[1] === 0 && cover[2] === 0) continue;
      const base: number = 3 * i;
      pixels[base] = encodeHumanSrgb(
        (1 - cover[0] * pigment0) * (1 - cover[1] * pigment0) * (1 - cover[2] * inflamed0),
      );
      pixels[base + 1] = encodeHumanSrgb(
        (1 - cover[0] * pigment1) * (1 - cover[1] * pigment1) * (1 - cover[2] * inflamed1),
      );
      pixels[base + 2] = encodeHumanSrgb(
        (1 - cover[0] * pigment2) * (1 - cover[1] * pigment2) * (1 - cover[2] * inflamed2),
      );
    }
  }
  return pixels;
}
