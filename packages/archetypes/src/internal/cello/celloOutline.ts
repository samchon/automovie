import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
type Point<D extends string> = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  D
>;

/** The waist between its two corners, from the lower one, right-hand side. */
const WAIST = [
  { wide: 0.55, up: 0.46 },
  { wide: 0.5, up: 0.53 },
  { wide: 0.54, up: 0.61 },
] as const;

/**
 * The outline of a cello's body as one ring of an extrusion: a round lower
 * bout, the waist drawn in between four corners and a round upper bout. It runs
 * from its lowest point at the origin up along `+Y`.
 *
 * @param size The body's length and its three widths.
 * @param grow Its size as a share of the full one, about the body's middle.
 * @returns Its points and arcs, counterclockwise from the lower left corner.
 */
export function celloOutline<D extends string>(
  size: Readonly<
    Record<"bodyLength" | "lowerBout" | "waist" | "upperBout", Bind<D>>
  >,
  grow: number,
): readonly Point<D>[] {
  const up = (share: number) =>
    scaled(0.5 + grow * (share - 0.5), size.bodyLength);
  const bout = (
    width: Bind<D>,
    middle: number,
    half: number,
    from: number,
    to: number,
  ): Point<D> => ({
    center: { x: 0, y: up(middle) },
    radii: {
      x: scaled(0.5 * grow, width),
      y: scaled(half * grow, size.bodyLength),
    },
    from,
    to,
    segments: 18,
  });
  const waist = (side: 1 | -1): Point<D>[] =>
    WAIST.map((point) => ({
      x: scaled(side * grow * point.wide, size.waist),
      y: up(point.up),
    }));
  return [
    bout(size.lowerBout, 0.24, 0.24, -225, 45),
    ...waist(1),
    bout(size.upperBout, 0.79, 0.21, -35, 215),
    ...waist(-1).reverse(),
  ];
}
