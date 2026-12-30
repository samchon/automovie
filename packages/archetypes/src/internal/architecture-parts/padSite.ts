import { contactSite } from "./contactSite";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** Flat rectangular contact site in the model frame (`+Y` out). */
export function padSite(
  size: readonly [width: IStandingBodies.Measure, depth: IStandingBodies.Measure],
  at: IStandingBodies.Point,
  turn?: IStandingBodies.IPlace["turn"],
): IStandingBodies.ISite {
  const [width, depth] = size;
  return contactSite({ type: "pad", width, depth }, at, turn);
}
