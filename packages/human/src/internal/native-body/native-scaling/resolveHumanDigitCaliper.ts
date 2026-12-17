import type { IHumanDigitCaliperCarrier } from "./IHumanDigitCaliperCarrier";
import type { IHumanNativeBuildParams } from "./IHumanNativeBuildParams";

/**
 * A refit can move the proximal skin knot without moving the joint. Locate
 * the prescribed material station on its named family, in any digit order.
 */
export function resolveHumanDigitCaliper(
  digits: readonly IHumanDigitCaliperCarrier[],
  kind: "finger" | "toe",
  sites: IHumanNativeBuildParams["digits"],
): IHumanNativeBuildParams["digits"][typeof kind] {
  const site: IHumanNativeBuildParams["digits"][typeof kind] = sites[kind];
  const limb: "arm" | "leg" = kind === "finger" ? "arm" : "leg";
  const carrier: IHumanDigitCaliperCarrier | undefined = digits.find(
    (digit: IHumanDigitCaliperCarrier): boolean =>
      digit.limb === limb && digit.knuckle && digit.family.name === site.family,
  );
  if (carrier === undefined)
    throw new Error("Missing " + kind + " caliper family " + site.family);
  const knots: readonly number[] = carrier.family.knots;
  if (site.station < knots[0]! || site.station > knots.at(-1)!)
    throw new Error(
      "The " + kind + " caliper at " + site.station +
      " mm lies outside " + site.family + "'s fitted stations",
    );
  return site;
}
