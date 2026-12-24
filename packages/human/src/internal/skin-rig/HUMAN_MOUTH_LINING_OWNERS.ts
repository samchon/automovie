import { pickHumanSurfaceOwners } from "./pickHumanSurfaceOwners";

/**
 * Surface owners of the oral lining: the band behind the rim of a skin that has
 * one, the slit between the lips and the cavity behind it.
 */
export const HUMAN_MOUTH_LINING_OWNERS: ReadonlySet<string> = new Set([
  "band.mouth",
  ...pickHumanSurfaceOwners(({ opening }) => opening === "mouth"),
]);
