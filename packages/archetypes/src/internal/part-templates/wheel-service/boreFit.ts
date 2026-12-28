import type { IPartPlace } from "../mechanism/IPartPlace";
import type { PartMeasure } from "../mechanism/PartMeasure";

/**
 * How the bore of a service wheel fits the pilot of a hub: it slides on, with at most 5 mm of
 * play all round, which is an estimate.
 *
 * @param radius The radius of the pilot or of the bore, metres.
 */
export function boreFit(radius: PartMeasure): NonNullable<IPartPlace["fit"]> {
  return { spec: "wheelServiceBore", radius, clearance: [0, 0.005] };
}
