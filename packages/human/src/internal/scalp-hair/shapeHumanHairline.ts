/**
 * Recession at the temples as a share of the head's height, the midpoint of
 * the 0.11 to 0.16 range of CharBaby's `sealed_buzz_receding_hairline` family.
 */
const RECESSION: number = (0.11 + 0.16) / 2;

/**
 * Raise the round hairline into another measured shape.
 *
 * The raise follows `generate_procedural_groom` in CharBaby's
 * src/charbaby/hair/procedural_corpus.py at 047e164d (MIT, Copyright (c) 2026
 * charbaby contributors), which adds Gaussian bands to the hairline's height on
 * the unit head and fades them out toward the nape. `mShaped` takes its
 * `temple_recession` band, centred at 0.55 of the half breadth. `bellShaped`
 * takes its midline band, 0.16 wide, whose author's range raises the line by
 * at most a hundredth, so its height is the measured one. The bands are read on
 * the round line.
 *
 * @param shape Hairline with a sourced boundary.
 * @param round Round hairline, polar angle from +Y at each azimuth, radians.
 * @param height Height of the vertex above the ray origin, metres.
 * @returns Hairline polar angle from +Y at each azimuth, radians.
 */
export function shapeHumanHairline(
  shape: "bellShaped" | "mShaped" | "round",
  round: (azimuth: number) => number,
  height: number,
): (azimuth: number) => number {
  if (shape === "round") return round;
  return (azimuth: number): number => {
    const polar: number = round(azimuth);
    const front: number = Math.sin(polar) * Math.cos(azimuth);
    const side: number = Math.abs(Math.sin(polar) * Math.sin(azimuth));
    const fade: number = 1 - clamp((0.1 - front) / 0.55);
    const raise: number = shape === "mShaped"
      ? RECESSION * band((side - 0.55) / 0.18) * clamp(front / 0.5)
      : (BELL / height) * band(side / 0.16);
    return Math.acos(Math.min(1, Math.cos(polar) + fade * raise));
  };
}

/**
 * Rise of a bell-shaped midline above the average hairline, metres.
 * Source: Zhang et al. 2026, PMC13597767, figure 1: "approximately 2 cm higher
 * than the population average".
 */
const BELL: number = 0.02;

function band(distance: number): number {
  return Math.exp(-distance * distance);
}

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}
