import { humanRootMergeExtend } from "../../root-attachment/root-merge/humanRootMergeExtend";
import type { IHumanDigitRootSetParams } from "../digit-roots/IHumanDigitRootSetParams";
import type { IHumanDigitRootSpec } from "../digit-roots/IHumanDigitRootSpec";
import { resolveHumanDigitRoot } from "../digit-roots/resolveHumanDigitRoot";
import { applyHumanDigitTipDome } from "../tip-dome/applyHumanDigitTipDome";
import type { IHumanDigitRay } from "./IHumanDigitRay";

/**
 * Keep assembly order independent of root registration order. Measure the
 * pad on the original wall before adding the buried station, which changes
 * the natural cubic interpolant even at the distal end of the ray.
 */
export function buildHumanDigits(
  rays: readonly IHumanDigitRay[],
  roots: IHumanDigitRootSetParams,
): Omit<IHumanDigitRay, "dome">[] {
  const seen: Set<string> = new Set();
  return rays.map((ray: IHumanDigitRay): Omit<IHumanDigitRay, "dome"> => {
    const digit: string = ray.family.name;
    if (seen.has(digit)) throw new Error("duplicate digit ray " + digit);
    seen.add(digit);
    const match: IHumanDigitRootSpec = resolveHumanDigitRoot(digit, ray.limb, roots);
    if (!(match.root.station < ray.family.knots[0]!))
      throw new Error("root must precede the first digit caliper " + digit);
    return {
      family: humanRootMergeExtend(
        applyHumanDigitTipDome(ray.family, ray.dome),
        match.root,
      ),
      limb: ray.limb,
      knuckle: ray.knuckle,
    };
  });
}
