import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";

/**
 * The outline of a comb: teeth of one width along local Y on a whole bridge, as
 * a fork's tines or a rake's.
 *
 * @param teeth How many teeth stand side by side.
 * @param gap Width of a gap over the width of a tooth.
 * @param width The comb's width along local X, from its first tooth to its last.
 * @param root Where the teeth leave the bridge, from the bridge's back at zero.
 * @param end Where the teeth end.
 * @returns The ring, for an `extrusion`.
 */
export function combOutline<D extends string>(
  teeth: number,
  gap: number,
  width: Bind<D>,
  root: Bind<D>,
  end: Bind<D>,
): readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, D>[] {
  // The width in teeth: every tooth and the gaps between them.
  const run: number = teeth + (teeth - 1) * gap;
  const place = (
    teethFromLeft: number,
    y: Bind<D>,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, D> => ({
    x: scaled(teethFromLeft / run - 0.5, width),
    y,
  });
  return [
    place(0, 0),
    place(run, 0),
    // Down each gap from the tooth at `+X` to the one at `-X`.
    ...Array.from({ length: teeth }, (_, back) => {
      const left: number = (teeth - 1 - back) * (1 + gap);
      const tooth = [place(left + 1, end), place(left, end)];
      return left === 0
        ? tooth
        : [...tooth, place(left, root), place(left - gap, root)];
    }).flat(),
  ];
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
