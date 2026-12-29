import type { IAutoMovieHumanPigmentation } from "@automovie/interface";

import type { IHumanSkinMarkLayer } from "../skin-marks/IHumanSkinMarkLayer";
import type { IHumanSkinPigmentChange } from "../skin-marks/IHumanSkinPigmentChange";
import type { IHumanSkinMarkTint } from "./IHumanSkinMarkTint";
import type { IHumanSkinPaint } from "./IHumanSkinPaint";
import { tintHumanSkinMark } from "./tintHumanSkinMark";

/**
 * Colour every kind of mark over each region of one person's skin.
 *
 * A mark that changes pigments acts on the pigments of the skin where it lies. At
 * a vertex its ratio is the colour of the skin that it covers in full over the
 * skin's own colour. Between vertices both colours are interpolated before they
 * are divided, as the drawn skin interpolates its own, so a patch that ends at
 * one colour on two regions keeps it on the way from one to the other.
 *
 * @param layers The marks and their emitted counts, when known. Empty slots retain their stream index.
 * @param pigmentation The authored pigments, or undefined for the prepared skin,
 *   whose regions are unknown.
 * @param paint The person's skin, or undefined without one.
 * @param cover The same skin wholly covered by one mark.
 * @param colors Linear RGB of the drawn skin up to one factor per channel, three
 *   per vertex.
 * @param corners Triangle vertex indices.
 * @returns One per layer, and the largest ratio of each at any vertex.
 */
export function prepareHumanSkinMarkTints(
  layers: readonly (Pick<IHumanSkinMarkLayer, "ink"> & { readonly count?: number })[],
  pigmentation: IAutoMovieHumanPigmentation | undefined,
  paint: Pick<IHumanSkinPaint, "base" | "factors" | "vertices"> | undefined,
  cover: (
    change: IHumanSkinPigmentChange,
  ) => Pick<IHumanSkinPaint, "base" | "factors">,
  colors: Float32Array,
  corners: ArrayLike<number>,
): { readonly tints: readonly IHumanSkinMarkTint[]; readonly most: readonly (readonly [number, number, number])[] } {
  const tints: IHumanSkinMarkTint[] = [];
  const most: (readonly [number, number, number])[] = [];
  for (const { ink, count } of layers) {
    if (count === 0) {
      tints.push({ ratio: NEUTRAL, local: null });
      most.push(NEUTRAL);
      continue;
    }
    const ratio: readonly [number, number, number] = tintHumanSkinMark(
      ink,
      pigmentation,
    );
    const top: [number, number, number] = [...ratio];
    most.push(top);
    if (paint === undefined || paint.base === null) {
      tints.push({ ratio, local: null });
      continue;
    }
    const { base, factors }: ReturnType<typeof cover> = cover(ink);
    const ratios: Float32Array = new Float32Array(colors.length);
    for (let i: number = 0; i < ratios.length; ++i) ratios[i] = ratio[i % 3]!;
    const departs: Uint8Array = new Uint8Array(colors.length / 3);
    for (let row: number = 0; row < paint.vertices.length; ++row) {
      const v: number = paint.vertices[row]!;
      for (let c: number = 0; c < 3; ++c) {
        const own: number = (base![c]! *
          factors[3 * row +
          c]!) /
          (paint.base[c]! *
          paint.factors[3 * row +
          c]!);
        if (Math.abs(own - ratio[c]!) <= SAME * ratio[c]!) continue;
        departs[v] = 1;
        ratios[3 * v + c] = own;
        top[c] = Math.max(top[c]!, own);
      }
    }
    const triangles: Uint8Array = Uint8Array.from(
      { length: corners.length / 3 },
      (_: unknown, t: number): number =>
        Math.max(
          departs[corners[3 * t]!]!,
          departs[corners[3 * t + 1]!]!,
          departs[corners[3 * t + 2]!]!,
        ),
    );
    tints.push({
      ratio,
      local: {
        triangles,
        read(triangle, weights, out): void {
          for (let c: number = 0; c < 3; ++c) {
            let marked: number = 0;
            let bare: number = 0;
            for (let k: number = 0; k < 3; ++k) {
              const at: number = 3 * corners[3 * triangle + k]! + c;
              // A gutter texel repeats the edge.
              const color: number = Math.max(0, weights[k]!) * colors[at]!;
              marked += color * ratios[at]!;
              bare += color;
            }
            out[c] = marked / bare;
          }
        },
      },
    });
  }
  return { tints, most };
}

const NEUTRAL: readonly [number, number, number] = [1, 1, 1];

/** Relative error of the vertex factors, which are single precision. */
const SAME: number = 1e-6;
