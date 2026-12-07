import type { IAutoMovieHumanF1SegmentLengths } from "@automovie/interface";

import { HUMAN_F1_FINGERS } from "../f1-segment-lengths-data/HUMAN_F1_FINGERS";
import { HUMAN_F1_SEGMENT_LENGTHS_F1 } from "./HUMAN_F1_SEGMENT_LENGTHS_F1";

/**
 * The ratios of a person's lengths to f1's; exactly one where they are equal.
 */
export function humanF1SegmentLengthsRatios(
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
): Record<
  Exclude<keyof IAutoMovieHumanF1SegmentLengths.IFields, "phalanges">,
  number
> & { phalanges: Record<string, IAutoMovieHumanF1SegmentLengths.IBones> } {
  function r(
    key: Exclude<keyof IAutoMovieHumanF1SegmentLengths.IFields, "phalanges">,
  ): number {
    return fields[key] / HUMAN_F1_SEGMENT_LENGTHS_F1[key];
  }
  return {
    upperArm: r("upperArm"),
    forearm: r("forearm"),
    thigh: r("thigh"),
    shank: r("shank"),
    pelvisToThorax: r("pelvisToThorax"),
    thoraxToHead: r("thoraxToHead"),
    headHeight: r("headHeight"),
    handLength: r("handLength"),
    handBreadth: r("handBreadth"),
    footLength: r("footLength"),
    footBreadth: r("footBreadth"),
    phalanges: Object.fromEntries(
      HUMAN_F1_FINGERS.map(
        (digit: string): [string, IAutoMovieHumanF1SegmentLengths.IBones] => {
          const base: IAutoMovieHumanF1SegmentLengths.IBones =
            HUMAN_F1_SEGMENT_LENGTHS_F1.phalanges[digit]!;
          const own: IAutoMovieHumanF1SegmentLengths.IBones =
            fields.phalanges[digit] ?? base;
          return [
            digit,
            [own[0] / base[0], own[1] / base[1], own[2] / base[2]],
          ];
        },
      ),
    ),
  };
}
