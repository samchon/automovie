import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";

/**
 * The share of a net's face that lies open between square meshes.
 *
 * @param size The width of a mesh, from twine to twine, and of its twine, metres.
 */
export function netOpening<D extends string>({ pitch, twine }: {
  readonly pitch: number;
  readonly twine: IAutoMovieModelDeclaration.IBind<number, D>;
}): IAutoMovieModelDeclaration.IArithmetic<D> {
  const open = difference<D>(1, quotient<D>(twine, pitch));
  return scaled<D>(open, open);
}
