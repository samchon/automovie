import type {
  IAutoMovieLocateSurfaceCoordinate,
  IAutoMovieSubdivisionParameter,
  IAutoMovieSurfaceCage,
} from "@automovie/interface";

import { readSurfaceFaceCoordinates } from "../mesh-sweep/readSurfaceFaceCoordinates";
import { locateCagePatchParameter } from "./locateCagePatchParameter";

/** Resolve a normalized patch coordinate to its cage face. */
export function locateSurfaceCoordinate(
  props: IAutoMovieLocateSurfaceCoordinate.IProps,
): IAutoMovieSubdivisionParameter {
  const { patch, s, t }: typeof props.coordinate = props.coordinate;
  const grid: IAutoMovieSurfaceCage.IPatch | undefined =
    props.cage.patches[patch];
  if (grid === undefined)
    throw new Error(
      `surface coordinate names patch ${patch}, which the cage lacks`,
    );
  if (
    !Number.isFinite(s) ||
    s < 0 ||
    s > 1 ||
    !Number.isFinite(t) ||
    t < 0 ||
    t > 1
  )
    throw new Error("surface coordinate s and t must lie in 0 to 1");
  if (!grid.grid)
    return locateCagePatchParameter(props.cage, patch, grid, s, t);
  if (
    grid.columns <= 0 ||
    grid.rows <= 0 ||
    grid.faces.length !== grid.columns * grid.rows
  )
    throw new Error("surface patch has an incomplete regular grid");
  const i: number = Math.min(grid.columns - 1, Math.floor(s * grid.columns));
  const j: number = Math.min(grid.rows - 1, Math.floor(t * grid.rows));
  const face: number = grid.faces[j * grid.columns + i]!;
  if (
    readSurfaceFaceCoordinates(props.cage, face, "surface coordinate")[0]
      .patch !== patch
  )
    throw new Error(`surface coordinate face ${face} belongs to another patch`);
  return {
    face,
    corner: null,
    u: s * grid.columns - i,
    v: t * grid.rows - j,
  };
}
