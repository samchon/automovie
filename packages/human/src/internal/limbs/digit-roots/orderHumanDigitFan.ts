import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import type { IHumanDigitRay } from "../distal-wall/IHumanDigitRay";
import type { IHumanDigitRegistrations } from "./IHumanDigitRegistrations";
import { compileHumanDigitRegistrations } from "./compileHumanDigitRegistrations";

/**
 * Select the rays that share the limb end. A side branch may be anywhere
 * in registration order. Never infer its role from its name or index.
 */
export function orderHumanDigitFan(
  digits: readonly Omit<IHumanDigitRay, "dome">[],
  limb: "arm" | "leg",
  registrations: IHumanDigitRegistrations,
): IAutoMovieHumanConicLoft.IFamily[] {
  const rays: ReadonlyMap<string, IAutoMovieHumanConicLoft.IFamily> =
    compileHumanDigitRegistrations(digits, registrations);
  const knuckles: Set<string> = new Set();
  for (const ray of digits)
    if (ray.limb === limb && ray.knuckle) knuckles.add(ray.family.name);
  const fan: IAutoMovieHumanConicLoft.IFamily[] = [];
  for (const { digit } of registrations[limb]) {
    if (!knuckles.has(digit)) continue;
    const family: IAutoMovieHumanConicLoft.IFamily = rays.get(digit)!;
    if (family.centres.length < 2)
      throw new Error("missing proximal digit direction " + digit);
    fan.push(family);
  }
  return fan;
}
