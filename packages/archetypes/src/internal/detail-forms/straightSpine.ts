import type {
  IAutoMovieModelDeclaration,
  IAutoMovieSweepSpine,
  IAutoMovieVector3,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "./IDetailForm";
import { cellHeight } from "./cellHeight";

/** The next two axes in cyclic order, so that a section seen against its axis runs counterclockwise. */
const ACROSS = { x: ["y", "z"], y: ["z", "x"], z: ["x", "y"] } as const;

/** The line through a cell's middle from its lower to its upper end, and the sizes across it. */
export function straightSpine<D extends string>(
  cell: IDetailForm.ICell<D>,
  axis: IDetailForm.Axis,
): {
  spine: IAutoMovieModelDeclaration.IBind<IAutoMovieSweepSpine, D>;
  across: readonly [IDetailForm.Length<D>, IDetailForm.Length<D>];
} {
  const { size, middle = 0 } = cell;
  const [u, v] = ACROSS[axis];
  const end = (side: 0 | 1): IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, D> => ({
    x: 0,
    y: middle,
    z: 0,
    [axis]: axis === "y" ? cellHeight(cell, side) : scaled(side - 0.5, size[axis]),
  });
  return {
    spine: { points: [end(0), end(1)], normal: { x: 0, y: 0, z: 0, [u]: 1 } },
    across: [size[u], size[v]],
  };
}
