import { contactSite } from "./contactSite";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** Straight working edge site along its local `+X`. */
export function edgeSite(
  length: IStandingBodies.Measure,
  at: IStandingBodies.Point,
  turn?: IStandingBodies.IPlace["turn"],
): IStandingBodies.ISite {
  return contactSite({ type: "edge", length }, at, turn);
}
