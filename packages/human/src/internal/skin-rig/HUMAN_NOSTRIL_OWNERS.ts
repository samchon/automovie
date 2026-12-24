import { pickHumanSurfaceOwners } from "./pickHumanSurfaceOwners";

/** Surface owners of the walls inside the nostrils. */
export const HUMAN_NOSTRIL_OWNERS: ReadonlySet<string> =
  pickHumanSurfaceOwners(({ opening }) => opening === "nose");
