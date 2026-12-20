import { AutoMovieGeometryResultOperations } from "../../operations/AutoMovieGeometryResultOperations";
import { AutoMovieGeometrySolidTraceOperations } from "../../operations/AutoMovieGeometrySolidTraceOperations";
import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidSurfaceJet1 } from "../solid-join/solidSurfaceJet1";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const solidDomainContains = AutoMovieGeometrySolidTraceOperations.solidDomainContains;

/**
 * Read a surface's first-order chart jet `(p, u, v)` inside its station
 * domain, preferring the package-private `solidSurfaceJet1` fast path when
 * registered and returning fresh unaliased 3-tuples.
 */
export function solidDomainJet1(
  surface: IAutoMovieSolidSurface,
  u: number,
  v: number,
): IAutoMovieResult<ISolidSurfaceJet1 | null, IAutoMovieGeometryError, null> {
  if (!solidDomainContains(surface, u)) return { success: true, value: null };
  const readJet1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = solidSurfaceJet1.get(surface);
  if (readJet1 !== undefined) {
    const sampled: IAutoMovieResult<
      ISolidSurfaceJet1,
      IAutoMovieGeometryError,
      null
    > = readJet1(u, v);
    if (!sampled.success) return sampled;
    const value: ISolidSurfaceJet1 = sampled.value;
    if (
      value.p.length !== 3 ||
      value.u.length !== 3 ||
      value.v.length !== 3
    )
      return refuseGeometry(
        "surface",
        "A surface jet row does not contain three coordinates.",
      );
    return {
      ...sampled,
      value: {
        p: [value.p[0], value.p[1], value.p[2]],
        u: [value.u[0], value.u[1], value.u[2]],
        v: [value.v[0], value.v[1], value.v[2]],
      },
    };
  }
  const sampled: IAutoMovieResult<
    IAutoMovieSolidSurface.IJet,
    IAutoMovieGeometryError,
    null
  > = surface.jet(u, v);
  if (!sampled.success) return sampled;
  const value: IAutoMovieSolidSurface.IJet = sampled.value;
  if (
    value.p.length !== 3 ||
    value.u.length !== 3 ||
    value.v.length !== 3 ||
    value.uu.length !== 3 ||
    value.uv.length !== 3 ||
    value.vv.length !== 3
  )
    return refuseGeometry(
      "surface",
      "A surface jet row does not contain three coordinates.",
    );
  return {
    ...sampled,
    value: {
      p: [value.p[0], value.p[1], value.p[2]],
      u: [value.u[0], value.u[1], value.u[2]],
      v: [value.v[0], value.v[1], value.v[2]],
    },
  };
}
