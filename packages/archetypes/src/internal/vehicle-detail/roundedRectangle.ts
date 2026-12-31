import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelEllipticArc,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";

/**
 * The four round corners of a rectangle in metres, counterclockwise from its upper right one.
 *
 * @param radius Less than half of either side.
 */
export function roundedRectangle<D extends string>(
  [left, right]: readonly [IDetailForm.Length<D>, IDetailForm.Length<D>],
  [foot, head]: readonly [IDetailForm.Length<D>, IDetailForm.Length<D>],
  radius: IDetailForm.Length<D>,
): readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelEllipticArc, D>[] {
  const [west, east] = [sum(left, radius), difference(right, radius)];
  const [south, north] = [sum(foot, radius), difference(head, radius)];
  return ([
    [east, north, 0, 90],
    [west, north, 90, 180],
    [west, south, 180, 270],
    [east, south, 270, 360],
  ] as const).map(
    ([x, y, from, to]) => ({
      center: { x, y },
      radii: { x: radius, y: radius },
      from,
      to,
    }),
  );
}
