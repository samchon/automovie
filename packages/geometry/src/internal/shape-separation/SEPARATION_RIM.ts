import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";

/** Corners of the polygon in a disc whose middle stands for that of the disc. */
const CORNERS: number = 64;

/**
 * Cosine and sine of each corner of a regular polygon.
 *
 * The polygon only decides which of the points that two flat sides share is
 * their middle. Its sides lie in the disc by 0.12 percent of the radius.
 */
export const SEPARATION_RIM: Float64Array = Float64Array.from(
  { length: 2 * CORNERS },
  (_, i) => {
    const angle: number = (2 * Math.PI * (i >> 1)) / CORNERS;
    return i % 2 === 0 ? cosBinary64(angle) : sinBinary64(angle);
  },
);
