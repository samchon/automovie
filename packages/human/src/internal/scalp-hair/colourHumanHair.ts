import { HUMAN_HAIR_BRIGHTEST } from "../hair-material/HUMAN_HAIR_BRIGHTEST";
import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import type { IHumanHairRandom } from "./IHumanHairRandom";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { createHumanHairRandom } from "./createHumanHairRandom";
import { dimHumanHair } from "./dimHumanHair";
import { easeHumanHair as ease } from "./easeHumanHair";

/**
 * Shade every point of every hair, over the colour of the cut's lightest hair.
 *
 * A hair has a brightness of its own, its first 34 mm are darker and its tip
 * lighter, and what lies under other hair is dimmed.
 *
 * @reference Humanoit src/hair-studio/strand-detail.js at ab8ca9cf (MIT), `shadeFiber`:
 *   the shades of root, tip and `environment`.
 *
 * @param strands Hair of the cut.
 * @param sky Share of the sky's light at every point.
 * @param blend Pigmented strands of a mixture, null for a single colour.
 * @returns Three linear factors a point, none above one.
 */
export function colourHumanHair(
  { count, points, positions, tones, keys }: IHumanHairStrands,
  sky: IHumanHairShade["sky"],
  blend: IHumanHairBlend | null,
): Float32Array {
  const out: Float32Array = new Float32Array(3 * count * points);
  for (let i: number = 0; i < count; ++i) {
    const random: IHumanHairRandom = createHumanHairRandom(keys[i]! ^ DYES);
    const dye: readonly number[] = blend !== null && random.next() >= blend.share
      ? blend.pigment
      : WHITE;
    let arc: number = 0;
    for (let k: number = 0; k < points; ++k) {
      const point: number = points * i + k;
      const at: number = 3 * point;
      if (k > 0) arc += Math.hypot(
        positions[at]! - positions[at - 3]!, positions[at + 1]! - positions[at - 2]!, positions[at + 2]! - positions[at - 1]!,
      );
      const root: number = 1 - 0.32 * 0.48 * (1 - ease(0, 0.034, arc));
      const light: number =
        tones[i]! * root * (1 +
          0.06 * ease(0.42, 1, k / (points - 1))) * dimHumanHair(sky[point]!) /
          HUMAN_HAIR_BRIGHTEST;
      for (let c: number = 0; c < 3; ++c) out[at + c] = light * dye[c]!;
    }
  }
  return out;
}

/** Opens a hair's dye apart from its growth. */
const DYES: number = 0x51ed270b;

/** Dye of a strand that shows the material's own colour. */
const WHITE: readonly number[] = [1, 1, 1];
