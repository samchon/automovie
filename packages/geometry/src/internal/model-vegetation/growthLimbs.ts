import { length } from "../vectors/vector3/length";
import type { IGrowthRule } from "./IGrowthRule";

/** Count the limbs of every level of an admitted growth before the first one is queued or sampled. */
export function growthLimbs(
  { seed, levels, habit, pull }: IGrowthRule,
): number[] {
  const pullLen: number = pull ? length(pull.direction) : 1;
  // Own pull direction norm can overflow binary64 on huge components.
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff || !levels.length ||
    (habit !== "leader" &&
      habit !== "fork") || pullLen <= 0 || pullLen === Infinity)
    throw new RangeError("Invalid growth seed, habit, levels or pull");
  const counts: number[] = [];
  let count: number = 1;
  for (
    const [i, { length, radius, taper, sections, bears }] of
    levels.entries()
  ) {
    if (
      length <= 0 ||
      radius <= 0 ||
      taper < 0 ||
      taper > 1 ||
      sections <= 0 ||
      !Number.isSafeInteger(sections)
    )
      throw new RangeError(`Invalid limb at level ${i}`);
    counts.push(count);
    if (bears && (!Number.isInteger(bears.count) || bears.count < 0 || bears.count > 0xffffffff ||
      bears.start < 0 || bears.start >= 1))
      throw new RangeError(`Invalid limb bearing at level ${i}`);
    if (i === levels.length - 1) {
      if (bears?.count)
        throw new RangeError("The terminal level cannot bear another limb");
    } else {
      if (habit === "fork" && taper === 1)
        throw new RangeError("A fork needs a nonzero terminal radius");
      count *= (bears?.count ?? 0) + Number(habit === "fork");
      if (!count)
        throw new RangeError("A level must be carried by a preceding limb");
    }
  }
  return counts;
}
