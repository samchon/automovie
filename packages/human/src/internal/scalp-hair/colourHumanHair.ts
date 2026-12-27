import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_HAIR_BRIGHTEST } from "../hair-material/HUMAN_HAIR_BRIGHTEST";
import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { dyeHumanHair } from "./dyeHumanHair";
import { toneHumanHair } from "./toneHumanHair";

/**
 * Colour every point of the hairs that are drawn one by one, over the colour of the
 * cut's lightest hair.
 *
 * A hair has a brightness of its own and is darker at its root and its tip. A ribbon has
 * no picture that could hold the light which other hair leaves it, so its colour does.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the colour of the detail
 *   strands of its portrait, without the light that it paints on the crown and the face
 *
 * @param strands Hair of the cut.
 * @param sky Share of the sky's light at every point.
 * @param blend Colours of the hairs, null where they are all alike.
 * @returns Three linear factors a point, none above one.
 */
export function colourHumanHair(
  { count, points, tones, keys }: Pick<IHumanHairStrands, "count" | "points" | "tones" | "keys">,
  sky: IHumanHairShade["sky"],
  blend: IHumanHairBlend | null,
): Float32Array {
  const out: Float32Array = new Float32Array(3 * count * points);
  for (let i: number = 0; i < count; ++i) {
    const own: number = 1 +
      0.19 * Math.max(-1, Math.min(1, (tones[i]! - 1) / 0.28));
    for (let k: number = 0; k < points; ++k) {
      const point: number = points * i + k;
      const dye: AutoMovieVector3Tuple = dyeHumanHair(
        keys[i]!,
        blend,
        k / (points - 1),
      );
      const light: number =
        own * toneHumanHair(k / (points - 1)) * (0.67 +
          0.47 * sky[point]!) /
          HUMAN_HAIR_BRIGHTEST;
      for (let c: number = 0; c < 3; ++c) out[3 * point + c] = light * dye[c]!;
    }
  }
  return out;
}
