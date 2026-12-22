import type { IAutoMovieEnvironmentSteps } from "@automovie/interface";

// pascalorg/editor d1a23f1 stair-sizing.ts, planStairSizing.
export function stepCount(
  rise: number, steps: IAutoMovieEnvironmentSteps, run?: number,
): number {
  const count: number = steps.count ?? Math.max(steps.minimumCount ?? 1, Math.ceil(rise / steps.maximumRiser!));
  const riser: number = rise / count;
  // Riser quotient rise / count can overflow to Infinity.
  if (riser <= 0 || riser === Infinity ||
    !Number.isSafeInteger(count) || count < 1 || count > 0xffffffff ||
    count < (steps.minimumCount ?? 1) || count > (steps.maximumCount ?? Infinity) ||
    riser < (steps.minimumRiser ?? 0) || riser > (steps.maximumRiser ?? Infinity))
    throw new RangeError(`Infeasible stair count ${count} or riser ${riser} m`);
  if (run !== undefined) {
    const going: number = run / count;
    // Going quotient run / count can overflow to Infinity.
    if (going <= 0 || going === Infinity || going < (steps.minimumGoing ?? 0) ||
      going > (steps.maximumGoing ?? Infinity))
      throw new RangeError(`Infeasible stair going ${going} m`);
  }
  return count;
}
