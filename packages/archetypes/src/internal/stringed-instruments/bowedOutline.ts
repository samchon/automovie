import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeCello } from "../../models/music/AutoMovieArchetypeCello";
import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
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
  grow: Bind<D>,
): readonly Point<D>[] {
  const up = (share: Bind<D>) =>
    scaled(sum<D>(0.5, scaled<D>(grow, difference<D>(share, 0.5))), size.bodyLength);
  const bout = (
    width: Bind<D>,
    middle: Bind<D>,
    half: number,
    from: Bind<D>,
    to: Bind<D>,
  ): Point<D> => ({
    center: { x: 0, y: up(middle) },
    radii: {
      x: scaled(scaled<D>(0.5, grow), width),
      y: scaled(scaled<D>(half, grow), size.bodyLength),
    },
    from,
    to,
  });
  const waist = (side: 1 | -1): Point<D>[] =>
    form.waist.map((point) => ({
      x: scaled(scaled<D>(side, scaled<D>(grow, point.wide)), size.waist),
      y: up(point.up),
    }));
  const { lowerEnd = BOUT_ENDS.lower, upperEnd = BOUT_ENDS.upper } = form;
  return [
    bout(size.lowerBout, form.lower, form.lower, difference<D>(-180, lowerEnd), lowerEnd),
    ...waist(1),
    bout(size.upperBout, difference<D>(1, form.upper), form.upper, scaled<D>(-1, upperEnd), sum<D>(180, upperEnd)),
    ...waist(-1).reverse(),
  ];
}
type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

type Point<D extends string> = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  D
>;
