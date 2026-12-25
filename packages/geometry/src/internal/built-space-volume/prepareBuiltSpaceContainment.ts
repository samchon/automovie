import type {
  IAutoMovieBuiltSpace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import {
  prepareSpaceShellContainsPoint,
} from "./prepareSpaceShellContainsPoint";

/** Prepare the containment predicate for one logical space's stated volume. */
export function prepareBuiltSpaceContainment(
  space: IAutoMovieBuiltSpace,
): (point: IAutoMovieVector3) => boolean {
  if (space.shell !== undefined)
    return prepareSpaceShellContainsPoint(space.shell);
  const source = space.cells;
  let cells: { normal: IAutoMovieVector3; limit: number }[][] | undefined;
  return (point) => {
    cells ??= source.map((cell) =>
      cell.planes.map((plane) => ({
        normal: plane.normal,
        limit: plane.offset + weldDistance(Math.abs(plane.offset)),
      })),
    );
    const near: number = weldDistance(Math.abs(point.x) + Math.abs(point.y) + Math.abs(point.z));
    return cells.some((cell) =>
      cell.every(({ normal, limit }) =>
        normal.x * point.x + normal.y * point.y + normal.z * point.z <= limit + near,
      ),
    );
  };
}
