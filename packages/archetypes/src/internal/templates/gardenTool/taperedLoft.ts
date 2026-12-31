import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Lofted rectangular cross sections whose widths, depths and lateral offsets vary along `+Y`. */
export function taperedLoft(
  stations: readonly {
    readonly y: M;
    readonly width: M;
    readonly depth: M;
    readonly x?: M;
    readonly z?: M;
  }[],
): NonNullable<IAutoMoviePartLeaf["drawing"]> {
  return AutoMovieArchetypeSketch.loft<string>(
    stations.map(({ y, width, depth, x = 0, z = 0 }) => {
      const corner = (
        right: 1 | -1,
        front: 1 | -1,
      ): AutoMovieArchetypeSketch.ISection["outline"][number] => ({
        point: [
          AutoMovieArchetypeMeasure.sum([x, AutoMovieArchetypeMeasure.product([0.5 * right, width])]),
          AutoMovieArchetypeMeasure.sum([z, AutoMovieArchetypeMeasure.product([0.5 * front, depth])]),
        ],
        corner: true,
      });
      return AutoMovieArchetypeSketch.section<string>(y, [
        corner(1, -1),
        corner(1, 1),
        corner(-1, 1),
        corner(-1, -1),
      ]);
    }),
  );
}
