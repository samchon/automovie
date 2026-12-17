import { smootherstep } from "./smootherstep";
import { smootherstepAcceleration } from "./smootherstepAcceleration";
import { smootherstepRate } from "./smootherstepRate";

/** The quintic step `smootherstep` and its first two derivatives at `u`. */
export function smootherstepJet(u: number): [number, number, number] {
  return [smootherstep(u), smootherstepRate(u), smootherstepAcceleration(u)];
}
