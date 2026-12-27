import { humanNailOwner } from "./humanNailOwner";
import { pickHumanSurfaceOwners } from "./pickHumanSurfaceOwners";

/** Surface owners of the nails of all fingers and toes. */
export const HUMAN_NAIL_OWNERS: ReadonlySet<string> = new Set(
  [...pickHumanSurfaceOwners(({ region }) => region === "hand" || region === "foot")].map(
    humanNailOwner,
  ),
);
