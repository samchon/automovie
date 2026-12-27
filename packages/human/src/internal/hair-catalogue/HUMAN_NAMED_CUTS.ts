import type {
  AutoMovieHumanHairStyle,
  IAutoMovieHumanHairDesign,
} from "@automovie/interface";

import { HUMAN_NAMED_HAIR } from "./HUMAN_NAMED_HAIR";

/**
 * Designs of each named cut, by the longest hair that each one is for.
 *
 * Lengths are those that the hair spans, metres. A crop stands up to 30 mm by the
 * contract and lies as combed up to 47 mm, beyond which it falls from a part.
 *
 * @reference [HumanGenProc](https://github.com/SamG-Coder/HumanGenProc): the 22 + 11 + 10 + 4 mm
 *   of its longest combed cut
 */
export const HUMAN_NAMED_CUTS: Readonly<Record<
  AutoMovieHumanHairStyle,
  readonly { readonly until: number; readonly design: IAutoMovieHumanHairDesign }[]
>> = {
  bob: [{ until: Infinity, design: HUMAN_NAMED_HAIR.bob }],
  short: [{ until: Infinity, design: HUMAN_NAMED_HAIR.short }],
  crop: [
    { until: 0.03, design: HUMAN_NAMED_HAIR.standingCrop },
    { until: 0.047, design: HUMAN_NAMED_HAIR.lyingCrop },
    { until: Infinity, design: HUMAN_NAMED_HAIR.fallingCrop },
  ],
};
