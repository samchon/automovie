/**
 * Subject-specific labial dimensions in the oral muzzle frame, millimetres and
 * dimensionless bow rise.
 */
export interface IHumanLipsLawInput {
  /** Mouth breadth from cheilion to cheilion, mm. */
  readonly width: number;
  /** Median upper vermilion height (labiale superius to stomion), mm. */
  readonly upper: number;
  /** Median lower vermilion height (stomion to labrale inferius), mm. */
  readonly lower: number;
  /** Cupid's bow relative crest rise over median upper vermilion height (`0` = flat bow). */
  readonly bow: number;
  /** Oral commissure drop below median stomion height, mm. */
  readonly fall: number;
}
