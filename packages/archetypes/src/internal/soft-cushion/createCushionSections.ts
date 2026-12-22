import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
} from "@automovie/interface";

type Quantity<Dimension extends string> =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/**
 * Loft sections of a swollen cushion centred on its part, with its width along
 * `X`, length along `Z` and thickness along `Y`. The seam round its sides has
 * the stated height, and the two broad faces swell from it to the thickness at
 * the middle.
 *
 * @param width Extent along `X`, metres.
 * @param length Extent along `Z`, metres.
 * @param thickness Extent along `Y` at the middle, metres.
 * @param seam Height of the side seam at `±Z`, at most a quarter of the
 *   thickness, metres.
 * @returns The sections from `-X` to `+X`.
 */
export function createCushionSections<Dimension extends string>(
  width: Quantity<Dimension>,
  length: Quantity<Dimension>,
  thickness: Quantity<Dimension>,
  seam: Quantity<Dimension>,
): readonly (readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelPoint, Dimension>[])[] {
  const halfWidth = { operator: "/", left: width, right: 2 } as const;
  const halfLength = { operator: "/", left: length, right: 2 } as const;
  const shoulder = { operator: "/", left: length, right: 4 } as const;
  const edge = { operator: "/", left: seam, right: 2 } as const;
  const negative = (value: Quantity<Dimension>) =>
    ({ operator: "*", left: -1, right: value }) as const;
  const section = (x: Quantity<Dimension>, half: Quantity<Dimension>) => [
    { x, y: negative(edge), z: negative(halfLength) },
    { x, y: negative(half), z: negative(shoulder) },
    { x, y: negative(half), z: shoulder },
    { x, y: negative(edge), z: halfLength },
    { x, y: edge, z: halfLength },
    { x, y: half, z: shoulder },
    { x, y: half, z: negative(shoulder) },
    { x, y: edge, z: negative(halfLength) },
  ];
  const end = { operator: "/", left: thickness, right: 8 } as const;
  const quarter = { operator: "*", left: 0.375, right: thickness } as const;
  const middle = { operator: "/", left: thickness, right: 2 } as const;
  const quarterX = { operator: "/", left: width, right: 4 } as const;
  return [
    section(negative(halfWidth), end),
    section(negative(quarterX), quarter),
    section(0, middle),
    section(quarterX, quarter),
    section(halfWidth, end),
  ];
}
