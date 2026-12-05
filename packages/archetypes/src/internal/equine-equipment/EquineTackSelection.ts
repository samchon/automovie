import type { IEquineTackPackSelection } from "./IEquineTackPackSelection";
import type { IEquineTackPlainSelection } from "./IEquineTackPlainSelection";

/**
 * The pack variant owns the croup piece clearance above the tail root.
 */
export type EquineTackSelection = IEquineTackPackSelection | IEquineTackPlainSelection;
