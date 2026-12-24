import type { HeldCones } from "./HeldCones";
import type { IHeldModel } from "./IHeldModel";
import { findWrenchPlane } from "./findWrenchPlane";
import { readHeldSum } from "./readHeldSum";
import { stateHeldControls } from "./stateHeldControls";

/** Measure how much farther the contacts would have to reach to bear an answer at its control numbers, metres. */
export function measureHeldNeed(
  model: IHeldModel,
  cones: HeldCones,
  values: readonly number[],
): number {
  const { degree, size: { length } } = model;
  let most: number = 0;
  for (
    const { cone, control, parts } of
    stateHeldControls(model, cones, values, false)
  ) {
    if (!cone) continue;
    const wrench: readonly number[] = parts.map((part) =>
      readHeldSum(part, values),
    );
    if (control === 0 || control === degree)
      for (const direction of cone.ends)
        most =
          Math.max(most, Math.abs(direction.reduce((sum, one, row) => sum + one * (wrench[row]! - cone.rest[row]!), 0)));
    most = Math.max(most, findWrenchPlane(cone, wrench)?.away ?? 0);
  }
  return length * most;
}
