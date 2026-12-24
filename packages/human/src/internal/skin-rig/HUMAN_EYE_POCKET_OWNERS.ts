import { pickHumanSurfaceOwners } from "./pickHumanSurfaceOwners";

/**
 * Owners of the wall behind the lids that holds an eyeball. From the posterior
 * edge of the lid margin inwards it is conjunctiva and no outer skin.
 */
export const HUMAN_EYE_POCKET_OWNERS: ReadonlySet<string> =
  pickHumanSurfaceOwners(({ opening }) => opening === "eye");
