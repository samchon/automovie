import type { IHumanArmTrajectorySmooth } from "./IHumanArmTrajectorySmooth";

/**
 * Prepare a convex model's linear term with the terms' gradient at an iterate
 * added to it: `2 w c r` per term, with `r` its residual at the iterate.
 * Parameter smooth: The context's terms.
 * Returns: The reader of the linear term, at each arm's coordinates at each
 * waypoint and the linear term without the gradient.
 */
export function prepareHumanArmSmoothGradient(
  smooth: IHumanArmTrajectorySmooth,
): (
  x: readonly (readonly (readonly number[])[])[],
  q: Float64Array,
) => Float64Array {
  return (
    x: readonly (readonly (readonly number[])[])[],
    q: Float64Array,
  ): Float64Array => {
    const out: Float64Array = Float64Array.from(q);
    for (const term of smooth.terms) {
      let r: number = term.offset;
      for (const [k, w] of term.from)
        r += w * x[term.arm]![k]![term.coordinate]!;
      for (let i: number = 0; i < term.index.length; ++i)
        out[term.index[i]!] =
          out[term.index[i]!]! + 2 * term.weight * term.coef[i]! * r;
    }
    return out;
  };
}
