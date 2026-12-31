import { contactSite } from "./contactSite";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** Round face or rim contact site, free to turn about its `+Y` normal. */
export function roundSite(
  radius: IStandingBodies.Measure,
  at: IStandingBodies.Point,
  turn?: IStandingBodies.IPlace["turn"],
  thickness?: IStandingBodies.Measure,
): IStandingBodies.ISite {
  return contactSite({ type: "round", radius, ...(thickness === undefined ? {} : { thickness }) }, at, turn);
}
