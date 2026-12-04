import type { IPlaced } from "./IPlaced";
import type { IFolded } from "./IFolded";

/**
 * One limb's state.
 */
export type Limb = IPlaced | IFolded;
