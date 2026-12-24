import type { IAutoMovieModelShapeGrowth } from "@automovie/interface";

import { formCapacityFailure } from "../form-geometry/formCapacityFailure";
import { FormFailure } from "../model-form/FormFailure";
import { growthLimbs } from "./growthLimbs";

/** Size the whole skin of the limbs before queuing or sampling the first branch. */
export function growthPlan(shape: IAutoMovieModelShapeGrowth, rings: readonly number[]): void {
  const { levels, habit, height, width, radius } = shape;
  if (height <= 0 || radius <= 0 || (width !== undefined && width < radius * 2))
    throw new RangeError("Invalid growth dimensions");
  const limbs: readonly number[] = growthLimbs(shape);
  let vertices: number = 0;
  let indices: number = 0;
  for (const [i, { taper, sections }] of levels.entries()) {
    const sides: number = rings[i]!;
    if (sides < 3 || !Number.isSafeInteger(sides)) throw new RangeError(`Invalid limb at level ${i}`);
    const count: number = limbs[i]!;
    const pointed: boolean = habit === "leader" || taper === 1;
    vertices += count * (sections * (sides + 1) + (pointed ? 1 : sides + 1));
    indices += count * sides * (6 * sections - (pointed ? 3 : 0));
  }
  const failure = formCapacityFailure(vertices, indices, { vertices: 0xffffffff, indices: 0xffffffff });
  if (failure) throw new FormFailure("model.growth", failure.errors);
}
