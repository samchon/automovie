import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";

/**
 * Fractional radial margin `1 / cos(pi / 24) - 1` by which the circumscribed 24-gon
 * used in opening-passage projections exceeds the inscribed circle radius (~0.863%).
 */
export const ROUND_POLYGON_PAD_SHARE: number = 1 / cosBinary64(Math.PI / 24) - 1;
