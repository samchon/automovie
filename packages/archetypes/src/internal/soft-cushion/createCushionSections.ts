import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import { scaled as mul } from "../authored-measures/scaled";
import { sum as add } from "../authored-measures/sum";
import { CUSHION_SWELLING } from "./CUSHION_SWELLING";
import type { ICushionSwelling } from "./ICushionSwelling";

/**
 * Loft sections of a stuffed cushion centred on its part, with its width along
 * `X`, length along `Z` and thickness along `Y`. The two broad faces swell from
 * the seam round the sides to the thickness at the middle.
 *
 * @param width Extent along `X`, metres.
 * @param length Extent along `Z`, metres.
 * @param thickness Extent along `Y` at the middle, metres.
 * @param seam Height of the side seam, metres.
 * @param swelling How the faces swell, the authored one when absent.
 * @returns The sections from `-X` to `+X`.
 */
export function createCushionSections<Dimension extends string>(
  width: Quantity<Dimension>,
  length: Quantity<Dimension>,
  thickness: Quantity<Dimension>,
  seam: Quantity<Dimension>,
  { rows, side: kept }: ICushionSwelling = CUSHION_SWELLING,
): readonly (readonly Point<Dimension>[])[] {
  /** The same swelling from side to side. */
  const whole = [
    ...rows
      .slice(1)
      .reverse()
      .map(({ at, rise }) => ({ at: -at, rise })),
    ...rows,
  ];
  return whole.map((across) => {
    const full = kept + (1 - kept) * across.rise;
    const face =
      (side: 1 | -1) =>
      ({ at, rise }: ICushionSwelling["rows"][number]): Point<Dimension> => ({
        x: mul(0.5 * across.at, width),
        y: mul(
          0.5 * side,
          add(mul(1 - full * rise, seam), mul(full * rise, thickness)),
        ),
        z: mul(0.5 * at, length),
      });
    return [...whole.map(face(-1)), ...[...whole].reverse().map(face(1))];
  });
}
type Quantity<Dimension extends string> = IAutoMovieModelDeclaration.IBind<
  number,
  Dimension
>;

type Point<Dimension extends string> = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelPoint,
  Dimension
>;
