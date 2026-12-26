import type { IAutoMovieConstructionLoft, IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";

type Length<D extends string> = IAutoMovieModelDeclaration.IExpression<D>;

/** Draw a rounded body at its poles, shoulders and widest section in local metres. */
export function ovalBody<D extends string>(
  x: Length<D>,
  y: Length<D>,
  z: Length<D>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieConstructionLoft, D> {
  // The shoulders and diagonals lie on the 45 degree meridians.
  const diagonal = Math.SQRT1_2;
  const ring = (height: number, share: number): Sketch.ISection<D> => {
    const across = (fraction: number) => scaled(share * fraction, x);
    const along = (fraction: number) => scaled(share * fraction, z);
    return Sketch.section(scaled(height, y), [
      { point: [across(1), 0] },
      { point: [across(diagonal), along(diagonal)] },
      { point: [0, along(1)] },
      { point: [across(-diagonal), along(diagonal)] },
      { point: [across(-1), 0] },
      { point: [across(-diagonal), along(-diagonal)] },
      { point: [0, along(-1)] },
      { point: [across(diagonal), along(-diagonal)] },
    ]);
  };
  return Sketch.loft([
    Sketch.section<D>(scaled(-1, y), [{ point: [0, 0] }]),
    ring(-diagonal, diagonal),
    ring(0, 1),
    ring(diagonal, diagonal),
    Sketch.section<D>(y, [{ point: [0, 0] }]),
  ]);
}
