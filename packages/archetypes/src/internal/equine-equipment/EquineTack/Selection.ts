import type { IPackSelection } from "./IPackSelection";
import type { IPlainSelection } from "./IPlainSelection";

/**
 * The pack variant owns the croup piece clearance above the tail root.
 */
export type Selection = IPackSelection | IPlainSelection;
