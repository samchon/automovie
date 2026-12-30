import { contactSite } from "./contactSite";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** Round bar grip contact site along its local `+X`, free to turn round it. */
export function gripSite(
  length: IStandingBodies.Measure,
  radius: IStandingBodies.Measure,
  at: IStandingBodies.Point,
  turn?: IStandingBodies.IPlace["turn"],
): IStandingBodies.ISite {
  return contactSite({ type: "grip", length, radius }, at, turn);
}
