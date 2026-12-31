import type { IAutoMovieModelOvalSection } from "@automovie/interface";

import { secondKind } from "../special-functions/ellipticIntegrals/secondKind";

/** Recover both semi-axes with a single evaluation of the complete elliptic integral. */
export function ovalSection(
  input: IAutoMovieModelOvalSection,
): { across: number; along: number; middle?: readonly [number, number] } {
  const { perimeter, ratio } = input;
  let { across, along } = input;
  if (perimeter !== undefined || ratio !== undefined) {
    if (
      across !== undefined ||
      along !== undefined ||
      !perimeter ||
      !ratio ||
      ratio <= 0
    )
      throw new RangeError("Choose either two radii or a perimeter and aspect ratio");
    const minor = Math.min(ratio, 1 / ratio);
    const major = perimeter / (4 * secondKind(1 - minor * minor));
    across = ratio >= 1 ? major : major * ratio;
    along = ratio >= 1 ? major / ratio : major;
  }
  // Own semi-axis ratio division can overflow binary64.
  if (
    !across ||
    !along ||
    Math.min(across, along) <= 0 ||
    Math.max(across, along) === Infinity
  )
    throw new RangeError("An oval needs two representable positive semi-axes");
  return input.middle ? { across, along, middle: input.middle } : { across, along };
}
