import { powBinary64 } from "../binary64/binary64Operations";

/**
 * Scale below which the solve uses axis-relative coordinates.
 *
 * This keeps products of two chart derivatives inside the working range.
 */
export const SURFACE_CHART_NORMALIZE_BELOW: number = powBinary64(2, -450);
