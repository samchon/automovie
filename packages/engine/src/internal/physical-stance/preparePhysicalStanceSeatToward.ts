/** Prepare a share's ramp toward its target by at most one substep's step. */
export function preparePhysicalStanceSeatToward(
  step: number,
): (share: number, target: number) => number {
  return (share: number, target: number): number =>
    share + Math.max(-step, Math.min(step, target - share));
}
