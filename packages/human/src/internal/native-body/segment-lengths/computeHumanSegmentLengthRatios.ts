import type { IAutoMovieHumanF1SegmentLengths } from "@automovie/interface";

import { humanSegmentLengthRatio } from "./humanSegmentLengthRatio";

/**
 * Compute dimensionless positive length ratios `fields / reference` for every
 * segment length field and phalangeal chain.
 *
 * Domain contract: refuses non-positive target or reference lengths.
 */
export function computeHumanSegmentLengthRatios(
  fields: IAutoMovieHumanF1SegmentLengths.IFields,
  reference: IAutoMovieHumanF1SegmentLengths.IFields,
  fingers: readonly string[],
): Record<
  Exclude<keyof IAutoMovieHumanF1SegmentLengths.IFields, "phalanges">,
  number
> & { phalanges: Record<string, IAutoMovieHumanF1SegmentLengths.IBones> } {
  function ratio(
    key: Exclude<keyof IAutoMovieHumanF1SegmentLengths.IFields, "phalanges">,
  ): number {
    return humanSegmentLengthRatio(fields[key], reference[key], key);
  }
  return {
    upperArm: ratio("upperArm"),
    forearm: ratio("forearm"),
    thigh: ratio("thigh"),
    shank: ratio("shank"),
    pelvisToThorax: ratio("pelvisToThorax"),
    thoraxToHead: ratio("thoraxToHead"),
    headHeight: ratio("headHeight"),
    handLength: ratio("handLength"),
    handBreadth: ratio("handBreadth"),
    footLength: ratio("footLength"),
    footBreadth: ratio("footBreadth"),
    phalanges: Object.fromEntries(
      fingers.map(
        (digit: string): [string, IAutoMovieHumanF1SegmentLengths.IBones] => {
          const base: IAutoMovieHumanF1SegmentLengths.IBones | undefined =
            reference.phalanges[digit];
          if (base === undefined)
            throw new Error("missing reference phalanges for " + digit);
          const own: IAutoMovieHumanF1SegmentLengths.IBones =
            fields.phalanges[digit] ?? base;
          return [
            digit,
            [
              humanSegmentLengthRatio(own[0], base[0], digit),
              humanSegmentLengthRatio(own[1], base[1], digit),
              humanSegmentLengthRatio(own[2], base[2], digit),
            ],
          ];
        },
      ),
    ),
  };
}
