import type {
  IAutoMovieBuiltSpace,
  IAutoMovieFluidDomain,
  IAutoMovieVector3,
} from "@automovie/interface";

import { builtSpaceContainsPoint } from "../built-space-volume/builtSpaceContainsPoint";
import { builtSpaceSubtree } from "../built-space-volume/builtSpaceSubtree";
import type { IStrayCellProps } from "./IStrayCellProps";

/**
 * The first bed point of the lattice standing outside the basin, or `null`.
 *
 * Measures origin plus every cell centre's X/Z and authored bed Y, not the
 * depth-shifted water surface or cell footprint. A point is accepted when any
 * root/descendant volume accepts it; subtree membership is built once and
 * volume predicates retain their own numerical limits.
 *
 * Walks every row-major cell once because arbitrary bed heights invalidate
 * inference from corner points. The caller supplies a domain admitted by
 * validateFluidDomain; local subtree records become collectible on return,
 * while the returned stray point belongs to the caller. Work is subtree
 * construction plus visited points times volume-predicate cost, with one point
 * at a time and no axis-index arrays.
 */
export function strayCell(props: IStrayCellProps): IAutoMovieVector3 | null {
  const domain: IAutoMovieFluidDomain = props.domain;
  const included: string[] = builtSpaceSubtree(
    props.environment.spaces,
    props.space,
  );
  const basin: IAutoMovieBuiltSpace[] = props.environment.spaces.filter(
    (space: IAutoMovieBuiltSpace): boolean => included.includes(space.id),
  );
  for (let row: number = 0; row < domain.grid.rows; ++row)
    for (let column: number = 0; column < domain.grid.columns; ++column) {
      const point: IAutoMovieVector3 = {
        x: domain.grid.origin.x + (column + 0.5) * domain.grid.cellX,
        y:
          domain.grid.origin.y + domain.bed[row * domain.grid.columns + column],
        z: domain.grid.origin.z + (row + 0.5) * domain.grid.cellZ,
      };
      if (
        basin.some((space: IAutoMovieBuiltSpace): boolean =>
          builtSpaceContainsPoint(space, point),
        ) === false
      )
        return point;
    }
  return null;
}
