import { pickHumanSurfaceOwners } from "./pickHumanSurfaceOwners";

/** Surface owners of the oral lining: the slit between the lips and the cavity behind it. */
export const HUMAN_MOUTH_LINING_OWNERS: ReadonlySet<string> =
  pickHumanSurfaceOwners(({ opening }) => opening === "mouth");
