import type {
  IAutoMovieMapSurfaceTier,
  IAutoMovieSurfaceCage,
  IAutoMovieSurfaceCoordinate,
} from "@automovie/interface";

import { locateSurfaceCoordinate } from "./locateSurfaceCoordinate";

/** Transfer a quad-local address between tiers of one network. */
export function mapSurfaceTier(
  props: IAutoMovieMapSurfaceTier.IProps,
): IAutoMovieMapSurfaceTier.IResult {
  function names(c: IAutoMovieSurfaceCage): string {
    return c.patches
      .map((p: IAutoMovieSurfaceCage.IPatch): string => p.name)
      .join("\u0000");
  }
  if (names(props.from) !== names(props.to))
    throw new Error("tiers must come from the same network");
  const corners: IAutoMovieSurfaceCage["corners"][number] | undefined =
    props.from.corners[props.at.face];
  if (corners === undefined)
    throw new Error(`face ${props.at.face} is out of range`);
  const { u, v }: typeof props.at = props.at;
  if (
    !Number.isFinite(u) ||
    u < 0 ||
    u > 1 ||
    !Number.isFinite(v) ||
    v < 0 ||
    v > 1
  )
    throw new Error("face coordinates must lie in 0 to 1");
  const w: number[] = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v];
  const coordinate: IAutoMovieSurfaceCoordinate = {
    patch: corners[0].patch,
    s: corners.reduce(
      (sum: number, c: IAutoMovieSurfaceCoordinate, k: number): number =>
        sum + w[k]! * c.s,
      0,
    ),
    t: corners.reduce(
      (sum: number, c: IAutoMovieSurfaceCoordinate, k: number): number =>
        sum + w[k]! * c.t,
      0,
    ),
  };
  return {
    at: locateSurfaceCoordinate({ cage: props.to, coordinate }),
    coordinate,
  };
}
