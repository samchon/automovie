import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { scaled } from "../authored-measures/scaled";
import { BOUT_ENDS } from "./BOUT_ENDS";

/**
 * The outline of a violin's, a cello's or a guitar's body as one ring of an
 * extrusion: a round lower bout, the waist drawn in and a round upper bout. It
 * runs from its lowest point at the origin up along `+Y`.
 *
 * @param size The body's length and its three widths.
 * @param form Where the bouts and the waist's corners lie along the body.
 * @param grow Its size as a share of the full one, about the body's middle.
 * @returns Its points and arcs, counterclockwise from the lower left corner.
 */
export function bowedOutline<D extends string>(
  size: Readonly<
    Record<"bodyLength" | "lowerBout" | "waist" | "upperBout", Bind<D>>
  >,
  form: AutoMovieArchetypeCello.IOutline,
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
  });
  const waist = (side: 1 | -1): Point<D>[] =>
    form.waist.map((point) => ({
      x: scaled(side * grow * point.wide, size.waist),
      y: up(point.up),
    }));
  const { lowerEnd = BOUT_ENDS.lower, upperEnd = BOUT_ENDS.upper } = form;
  return [
    bout(size.lowerBout, form.lower, form.lower, -180 - lowerEnd, lowerEnd),
    ...waist(1),
    bout(size.upperBout, 1 - form.upper, form.upper, -upperEnd, 180 + upperEnd),
    ...waist(-1).reverse(),
  ];
}
type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

type Point<D extends string> = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  D
>;
