import { powBinary64 } from "../binary64/binary64Operations";

/** Beyond this index, binary64 loses quarter-cell steps. */
export const CORD_GRID_CELL_LIMIT: number = powBinary64(2, 51);
