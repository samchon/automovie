import type { IAutoMovieModelShapeGrowth } from "@automovie/interface";

import { formCapacityFailure } from "../form-geometry/formCapacityFailure";
import { FormFailure } from "../model-form/FormFailure";
import { length } from "../vectors/vector3/length";

/** Count the complete generation tree before queuing or sampling its first branch. */
export function growthPlan(shape: IAutoMovieModelShapeGrowth, rings: readonly number[]): void {
  const { seed, levels, habit, height, width, radius, pull } = shape;
  const pullLen: number = pull ? length(pull.direction) : 1;
  // Own pull direction norm can overflow binary64 on huge components.
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff || !levels.length ||
    (habit !== "leader" && habit !== "fork") || height <= 0 || radius <= 0 ||
    (width !== undefined && width < radius * 2) ||
    (pull && (pullLen <= 0 || pullLen === Infinity)))
    throw new RangeError("Invalid growth dimensions, seed or pull");
  let count: number = 1;
  let vertices: number = 0;
  let indices: number = 0;
  for (const [i, level] of levels.entries()) {
    const { length, radius, taper, sections, bears } = level;
    const sides: number = rings[i]!;
    if (length <= 0 || radius <= 0 ||
      taper < 0 || taper > 1 || sections <= 0 || !Number.isSafeInteger(sections) ||
      sides < 3 || !Number.isSafeInteger(sides))
      throw new RangeError(`Invalid limb at level ${i}`);
    const pointed = habit === "leader" || taper === 1;
    vertices += count * (sections * (sides + 1) + (pointed ? 1 : sides + 1));
    indices += count * sides * (6 * sections - (pointed ? 3 : 0));
    if (bears && (!Number.isInteger(bears.count) || bears.count < 0 || bears.count > 0xffffffff ||
      bears.start < 0 || bears.start >= 1))
      throw new RangeError(`Invalid limb bearing at level ${i}`);
    if (i === levels.length - 1) {
      if (bears?.count) throw new RangeError("The terminal level cannot bear another limb");
    } else {
      if (habit === "fork" && pointed) throw new RangeError("A fork needs a nonzero terminal radius");
      count *= (bears?.count ?? 0) + Number(habit === "fork");
      if (!count) throw new RangeError("A level must be carried by a preceding limb");
    }
  }
  const failure = formCapacityFailure(vertices, indices, { vertices: 0xffffffff, indices: 0xffffffff });
  if (failure) throw new FormFailure("model.growth", failure.errors);
}
