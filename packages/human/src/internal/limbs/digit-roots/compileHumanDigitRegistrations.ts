import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { IHumanDigitRay } from "../distal-wall/IHumanDigitRay";
import type { IHumanDigitRegistrations } from "./IHumanDigitRegistrations";
import { validateHumanDigitRegistration } from "./validateHumanDigitRegistration";

/**
 * Bind each unique ray to exactly one registration on its carrier. Preserve
 * merge order independently of placement order. This only indexes source
 * families, without evaluating a surface or preparing an unused nail.
 * A single-carrier query is independent of the other carrier's calibration.
 * Whole-body admission still enforces global uniqueness and coverage.
 */
export function compileHumanDigitRegistrations(
  digits: readonly Omit<IHumanDigitRay, "dome">[],
  registrations: IHumanDigitRegistrations,
  only?: "arm" | "leg",
): ReadonlyMap<string, IAutoMovieHumanConicLoft.IFamily> {
  const rays: Map<string, Omit<IHumanDigitRay, "dome">> = new Map();
  for (const ray of digits) {
    if (only !== undefined && ray.limb !== only) continue;
    const name: string = ray.family.name;
    if (rays.has(name)) throw new Error("duplicate digit ray " + name);
    rays.set(name, ray);
  }
  const ordered: Map<string, IAutoMovieHumanConicLoft.IFamily> = new Map();
  for (const limb of ["arm", "leg"] as const) {
    if (only !== undefined && limb !== only) continue;
    for (const spec of registrations[limb]) {
      const ray: Omit<IHumanDigitRay, "dome"> | undefined = rays.get(
        spec.digit,
      );
      if (ray === undefined)
        throw new Error("unknown digit registration " + spec.digit);
      if (ordered.has(spec.digit))
        throw new Error("duplicate digit registration " + spec.digit);
      if (ray.limb !== limb)
        throw new Error("wrong limb for digit registration " + spec.digit);
      validateHumanDigitRegistration(spec, ray.family.knots.length);
      ordered.set(spec.digit, ray.family);
    }
  }
  if (ordered.size !== rays.size)
    for (const name of rays.keys())
      if (!ordered.has(name))
        throw new Error("missing digit registration " + name);
  return ordered;
}
