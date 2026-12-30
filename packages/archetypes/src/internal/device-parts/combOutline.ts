import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { tineRow } from "./tineRow";

/**
 * The outline of a comb: teeth of one width along local Y on a whole bridge, as
 * a fork's tines or a rake's.
 *
 * @param teeth How many teeth stand side by side.
 * @param gap Width of a gap over the width of a tooth.
 * @param width The comb's width along local X, from its first tooth to its last.
 * @param root Where the teeth leave the bridge, from the bridge's back at zero.
 * @param end Where the teeth end.
 * @returns The bridge edge and the remaining edges of the extrusion, one group per row.
 */
export function combOutline<D extends string>(
  teeth: number,
  gap: number,
  width: Bind<D>,
  root: Bind<D>,
  end: Bind<D>,
): {
  outer: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelOutlinePoint, D>[];
  group: IAutoMovieModelDeclaration.IGroup<D>;
} {
  const { count, index, place } = tineRow<D>(teeth, gap, width);
  return {
    outer: [{ x: scaled<D>(-0.5, width), y: 0 }, { x: scaled<D>(0.5, width), y: 0 }],
    group: {
      count,
      index,
      each: { outlines: { tines: [place(1, end), place(0, end)] } },
      beforeLast: { outlines: { tines: [place(0, root), place(scaled<never>(-1, gap), root)] } },
    },
  };
}

type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
