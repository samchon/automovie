/**
 * How far a leg vaulting over a step lifts the hip, metres.
 */
export function prepareWalkRootExcursion(
  leg: number,
): (step: number) => number {
  return (step: number): number =>
    leg - Math.sqrt(leg * leg - (step * step) / 4);
}
