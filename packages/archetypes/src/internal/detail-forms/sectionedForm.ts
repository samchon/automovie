import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import type { IDetailForm } from "./IDetailForm";

/**
 * A body between polygons square to local Y at stated heights, straight from one to the next,
 * such as a ground blade or the head of an axe.
 *
 * @param rows From the lowest up, each with as many corners in metres as the first,
 *   counterclockwise from X toward Z.
 */
export function sectionedForm<D extends string>(
  rows: readonly Readonly<{
    y: IDetailForm.Length<D>;
    corners: readonly (readonly [x: IDetailForm.Length<D>, z: IDetailForm.Length<D>])[];
  }>[],
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISweep, D> {
  const low = rows[0]!.y;
  const high = rows.at(-1)!.y;
  return AutoMovieArchetypeSketch.sweep<D>({
    correspondence: "parameter",
    spine: {
      points: [low, high].map((y) => ({ x: 0, y, z: 0 })),
      normal: { x: 0, y: 0, z: 1 },
    },
    stations: rows.map(({ y, corners }, index) => ({
      at: index === 0 ? 0 : index === rows.length - 1 ? 1 : quotient(difference(y, low), difference(high, low)),
      // The section's own axes are Z and X, so its corners run the other way round.
      section: { type: "polygon", points: corners.map(([x, z]) => ({ x: z, y: x })).reverse() },
    })),
  });
}
