import type { IBarPullSize } from "./IBarPullSize";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";

/** The pull of the doors and drawers of the storage family. */
export const STORAGE_PULL: IBarPullSize<AutoMovieArchetypeStorage.Dimension> = {
  length: { dimension: "pullLength" },
  diameter: { dimension: "pullDiameter" },
  clearance: { dimension: "pullClearance" },
};
