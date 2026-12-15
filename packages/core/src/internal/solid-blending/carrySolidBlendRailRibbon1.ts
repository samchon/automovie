import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { IConstructionPortBandJet1 } from "../construction-port/IConstructionPortBandJet1";
import { extendKeptSideConstructionPortBand1 } from "../construction-port/extendKeptSideConstructionPortBand1";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidSurfaceJet1 } from "../solid-join/solidSurfaceJet1";
import type { BlendRailRibbonReader1 } from "./BlendRailRibbonReader1";
import type { ICarrySolidBlendRailAcross } from "./ICarrySolidBlendRailAcross";
import type { ICarrySolidBlendRailChart } from "./ICarrySolidBlendRailChart";
import type { ICarrySolidBlendRailCurve } from "./ICarrySolidBlendRailCurve";
import { carrySolidBlendRailInside } from "./carrySolidBlendRailInside";

const CLOCK_CACHE_LIMIT: number = 256;

interface ICachedClockEntry {
  readonly edge: ICarrySolidBlendRailCurve;
  readonly into: ICarrySolidBlendRailCurve;
  readonly zeroJet1: ISolidSurfaceJet1;
}

/**
 * First-order (`D1`) kept-side sweep matching `carrySolidBlendRailRibbon`
 * bitwise on `(p, s, v)`, caching per-clock `(edge(c), into(c))` and the
 * `s`-invariant `lambda = 0` surface `D1` jet across station rows.
 */
export function carrySolidBlendRailRibbon1(
  surface: IAutoMovieSolidSurface,
  edge: ICarrySolidBlendRailChart,
  into: ICarrySolidBlendRailAcross,
  reach: number,
): BlendRailRibbonReader1 | null {
  const [low, high]: readonly [number, number] = into.bounds;
  if (
    !carrySolidBlendRailInside(surface, [
      edge.u.bounds[0] + reach * Math.min(0, low),
      edge.u.bounds[1] + reach * Math.max(0, high),
    ])
  )
    return null;
  const read1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = solidSurfaceJet1.get(surface);
  const clockCache: Map<number, ICachedClockEntry> = new Map();
  return (
    s: number,
    c: number,
  ): IAutoMovieResult<IConstructionPortBandJet1, IAutoMovieGeometryError, null> => {
    const cached: ICachedClockEntry | undefined = clockCache.get(c);
    if (cached !== undefined)
      return extendKeptSideConstructionPortBand1(
        surface,
        cached.edge,
        cached.into,
        s,
        cached.zeroJet1,
      );
    const edgeAt: ICarrySolidBlendRailCurve = edge.at(c);
    const intoAt: ICarrySolidBlendRailCurve = into.at(c);
    const zeroRead: IAutoMovieResult<
      ISolidSurfaceJet1,
      IAutoMovieGeometryError,
      null
    > =
      read1 !== undefined
        ? read1(edgeAt.p[0], edgeAt.p[1])
        : surface.jet(edgeAt.p[0], edgeAt.p[1]);
    if (!zeroRead.success) return zeroRead;
    const zeroJet1: ISolidSurfaceJet1 = zeroRead.value;
    if (
      (zeroRead.warnings === undefined || zeroRead.warnings.length === 0) &&
      Number.isFinite(c)
    ) {
      if (clockCache.size >= CLOCK_CACHE_LIMIT) clockCache.clear();
      clockCache.set(c, {
        edge: edgeAt,
        into: intoAt,
        zeroJet1: {
          p: [zeroJet1.p[0], zeroJet1.p[1], zeroJet1.p[2]],
          u: [zeroJet1.u[0], zeroJet1.u[1], zeroJet1.u[2]],
          v: [zeroJet1.v[0], zeroJet1.v[1], zeroJet1.v[2]],
        },
      });
    }
    const result: ReturnType<typeof extendKeptSideConstructionPortBand1> =
      extendKeptSideConstructionPortBand1(
        surface,
        edgeAt,
        intoAt,
        s,
        zeroJet1,
        zeroRead.warnings === undefined || zeroRead.warnings.length === 0,
      );
    if (zeroRead.warnings === undefined || zeroRead.warnings.length === 0)
      return result;
    return {
      ...result,
      warnings: [...zeroRead.warnings, ...(result.warnings ?? [])],
    };
  };
}
