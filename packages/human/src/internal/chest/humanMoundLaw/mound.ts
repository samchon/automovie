import type { IRadii } from "./IRadii";
import type { IMound } from "./IMound";
import { BASE_EXPONENT } from "./BASE_EXPONENT";
import { volume } from "./volume";
import { projection } from "./projection";

export function mound(target: number, prior: IMound, bounds: Partial<IRadii> = {}): IMound {
  const ratio: number = (target / volume(prior)) ** BASE_EXPONENT;
  function bounded(name: keyof IRadii): number {
    const bound: number | undefined = bounds[name];
    if (bound !== undefined && bound <= 0) throw new Error("mound law: the " + name + " bound must be positive");
    return bound === undefined
      ? prior.radii[name] * ratio
      : Math.min(bound, prior.radii[name] * ratio);
  }
  const radii: IRadii = {
    medial: bounded("medial"),
    lateral: bounded("lateral"),
    inferior: bounded("inferior"),
  };
  return { radii, projection: projection(target, radii) };
}
