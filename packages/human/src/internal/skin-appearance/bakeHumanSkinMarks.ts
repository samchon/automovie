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
  marks: Pick<IHumanSkinMarks, "sample">,
): Uint8Array {
  const { size }: IHumanSkinUnwrap = unwrap;
  const pixels: Uint8Array = new Uint8Array(3 * owners.length).fill(255);
  const weights: [number, number, number] = [0, 0, 0];
  const cover: [number, number, number] = [0, 0, 0];
  for (let i: number = 0; i < owners.length; ++i) {
    const t: number = owners[i]!;
    if (t < 0) continue;
    const x: number = i % size;
    weighHumanSkinTexel(unwrap, t, x, (i - x) / size, weights);
    marks.sample(t, weights[0], weights[1], weights[2], cover);
    if (cover[0] === 0 && cover[1] === 0 && cover[2] === 0) continue;
    for (let c: number = 0; c < 3; ++c) {
      const pigment: number = 1 - HUMAN_SKIN_MARK_COLOR.pigment[c]!;
      const inflamed: number = 1 - HUMAN_SKIN_MARK_COLOR.inflamed[c]!;
      pixels[3 * i + c] = encodeHumanSrgb(
        (1 - cover[0] * pigment) * (1 - cover[1] * pigment) * (1 - cover[2] * inflamed),
      );
    }
  }
  return pixels;
}
