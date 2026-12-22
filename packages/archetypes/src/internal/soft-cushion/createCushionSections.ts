import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
} from "@automovie/interface";

import { scaled as mul } from "../authored-measures/scaled";
import { sum as add } from "../authored-measures/sum";

type Quantity<Dimension extends string> = IAutoMovieModelDeclaration.IBind<
  number,
  Dimension
>;
type Point<Dimension extends string> = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelPoint,
  Dimension
>;

/** A place across a cushion and how far its faces have swollen there. */
interface ISwelling {
  /** Place from the middle, 0, to a side, 1 or -1. */
  readonly at: number;

  /** Share of the full swelling. */
  readonly rise: number;
}

/** The authored swelling of a stuffed cover from its middle to a side. */
const HALF: readonly ISwelling[] = [
  { at: 0, rise: 1 },
  { at: 0.3, rise: 0.95 },
  { at: 0.55, rise: 0.82 },
  { at: 0.75, rise: 0.62 },
  { at: 0.88, rise: 0.41 },
  { at: 0.96, rise: 0.2 },
  { at: 1, rise: 0 },
];

/** The same swelling from side to side. */
const WHOLE: readonly ISwelling[] = [
  ...HALF.slice(1)
    .reverse()
    .map(({ at, rise }) => ({ at: -at, rise })),
  ...HALF,
];

/** Share of the swelling that the filling keeps along the two `X` sides. */
const SIDE = 0.06;

/**
 * Loft sections of a stuffed cushion centred on its part, with its width along
 * `X`, length along `Z` and thickness along `Y`. The two broad faces swell from
 * the seam round the sides to the thickness at the middle.
 *
 * @param width Extent along `X`, metres.
 * @param length Extent along `Z`, metres.
 * @param thickness Extent along `Y` at the middle, metres.
 * @param seam Height of the side seam, metres.
 * @returns The sections from `-X` to `+X`.
 */
export function createCushionSections<Dimension extends string>(
  width: Quantity<Dimension>,
  length: Quantity<Dimension>,
  thickness: Quantity<Dimension>,
  seam: Quantity<Dimension>,
): readonly (readonly Point<Dimension>[])[] {
  return WHOLE.map((across) => {
    const full = SIDE + (1 - SIDE) * across.rise;
    const face =
      (side: 1 | -1) =>
      ({ at, rise }: ISwelling): Point<Dimension> => ({
        x: mul(0.5 * across.at, width),
        y: mul(
          0.5 * side,
          add(mul(1 - full * rise, seam), mul(full * rise, thickness)),
        ),
        z: mul(0.5 * at, length),
      });
    return [...WHOLE.map(face(-1)), ...[...WHOLE].reverse().map(face(1))];
  });
}
