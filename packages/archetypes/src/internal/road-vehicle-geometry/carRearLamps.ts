/** The lenses of one side's rear lamps, which ride on what they are set in. */
export function carRearLamps(side: "left" | "right"): readonly string[] {
  return [`tail-lamp-${side}`, `indicator-rear-${side}`];
}
