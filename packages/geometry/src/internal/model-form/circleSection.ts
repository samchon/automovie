import type { ITurnedSection } from "./ITurnedSection";

/** The integrals of a circle whose centre lies `out` from the axis at the height `base`. */
export function circleSection(
  out: number,
  radius: number,
  base: number,
): ITurnedSection {
  const area: number = Math.PI * radius * radius;
  const spread: number = radius * radius / 4;
  return {
    base,
    out: area * out,
    outOut: area * (out * out + spread),
    outOutOut: area * out * (out * out + 3 * spread),
    outUp: 0,
    outUpUp: area * out * spread,
    outOutUp: 0,
  };
}
