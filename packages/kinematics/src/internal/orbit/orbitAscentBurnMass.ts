import type { IOrbitAscentBurn } from "./IOrbitAscentBurn";

/** Read attached mass without subtracting a nearly exhausted wet stack. */
export function orbitAscentBurnMass(
  burn: IOrbitAscentBurn,
  time: number,
): number {
  return burn.spent +
    burn.propellant * ((burn.end -
    time) /
    (burn.end -
    burn.start));
}
