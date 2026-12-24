import { formCapacityFailure } from "../form-geometry/formCapacityFailure";
import { FormFailure } from "../model-form/FormFailure";
import type { IGrowthRule } from "./IGrowthRule";
import { growthLimbs } from "./growthLimbs";

/** Size the whole skin of the limbs before queuing or sampling the first branch. */
export function growthPlan(
  rule: IGrowthRule,
  rings: readonly number[],
): void {
  const limbs: readonly number[] = growthLimbs(rule);
  let vertices: number = 0;
  let indices: number = 0;
  for (const [i, { taper, sections }] of rule.levels.entries()) {
    const sides: number = rings[i]!;
    if (sides < 3 || !Number.isSafeInteger(sides))
      throw new RangeError(`Invalid limb at level ${i}`);
    const count: number = limbs[i]!;
    const pointed: boolean = taper === 1;
    vertices += count * (sections * (sides + 1) + (pointed ? 1 : sides + 1));
    indices += count * sides * (6 * sections - (pointed ? 3 : 0));
  }
  const failure = formCapacityFailure(vertices, indices, {
    vertices: 0xffffffff,
    indices: 0xffffffff,
  });
  if (failure) throw new FormFailure("model.growth", failure.errors);
}
