import { length } from "../vectors/vector3/length";
import type { IGrowthRule } from "./IGrowthRule";

/** Count the limbs of every level of an admitted growth before the first one is queued or sampled. */
export function growthLimbs(
  { seed, levels, pull, fit }: IGrowthRule,
): number[] {
  const pullLen: number = pull ? length(pull.direction) : 1;
  // Own pull direction norm can overflow binary64 on huge components.
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff || !levels.length ||
    pullLen <= 0 || pullLen === Infinity)
    throw new RangeError("Invalid growth seed, levels or pull");
  if (fit && (fit.height <= 0 || fit.radius <= 0))
    throw new RangeError("Invalid growth dimensions");
  const counts: number[] = [];
  let count: number = 1;
  for (
    const [i, { length, radius, taper, sections, bears, goesOn = false }] of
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
      bears.start < 0 || bears.start >= 1 ||
      (bears.shorter !== undefined && (bears.shorter < 0 || bears.shorter > 1))))
      throw new RangeError(`Invalid limb bearing at level ${i}`);
    if (i === levels.length - 1) {
      if (bears?.count || goesOn)
        throw new RangeError("The terminal level cannot bear another limb or go on");
    } else {
      if (goesOn && taper === 1)
        throw new RangeError("A limb that goes on needs a radius at its end");
      count *= (bears?.count ?? 0) + Number(goesOn);
      if (!count)
        throw new RangeError("A level must be carried by a preceding limb");
    }
  }
  return counts;
}
