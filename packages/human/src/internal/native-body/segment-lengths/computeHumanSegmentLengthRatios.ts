import type { IAutoMovieHumanF1SegmentLengths } from "@automovie/interface";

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
    const value: number = fields[key];
    const base: number = reference[key];
    if (!(value > 0) || !(base > 0))
      throw new Error("segment length must be positive: " + key);
    return value / base;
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
          if (
            !(own[0] > 0 && own[1] > 0 && own[2] > 0) ||
            !(base[0] > 0 && base[1] > 0 && base[2] > 0)
          )
            throw new Error("phalangeal bone lengths must be positive: " + digit);
          return [
            digit,
            [own[0] / base[0], own[1] / base[1], own[2] / base[2]],
          ];
        },
      ),
    ),
  };
}
