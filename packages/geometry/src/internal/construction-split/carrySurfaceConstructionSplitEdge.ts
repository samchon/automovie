import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { AutoMovieGeometryUnitStepOperations } from "../../operations/AutoMovieGeometryUnitStepOperations";
import type {
  IAutoMovieConstructionBandEdge,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidSurfaceJet1 } from "../solid-join/solidSurfaceJet1";

import type { ConstructionSplitEdgeVec3 } from "./ConstructionSplitEdgeVec3";
import type { ISplitEdgeLoopJet1 } from "./ISplitEdgeLoopJet1";

const smootherstep = AutoMovieGeometryUnitStepOperations.smootherstep;
const smootherstepAcceleration = AutoMovieGeometryUnitStepOperations.smootherstepAcceleration;
const smootherstepRate = AutoMovieGeometryUnitStepOperations.smootherstepRate;

export function carrySurfaceConstructionSplitEdge(
  strip: IAutoMovieSolidSurface,
  length: number,
  edge: IAutoMovieConstructionBandEdge.Loop,
  start?: IAutoMovieConstructionBandEdge.Loop,
  edge1?: (
    c: number,
  ) => IAutoMovieResult<ISplitEdgeLoopJet1, IAutoMovieGeometryError, null>,
  start1?: (
    c: number,
  ) => IAutoMovieResult<ISplitEdgeLoopJet1, IAutoMovieGeometryError, null>,
): IAutoMovieSolidSurface {
  const zero: ConstructionSplitEdgeVec3 = [0, 0, 0];
  const blank: IAutoMovieConstructionBandEdge.ILoopJet = {
    p: zero,
    d1: zero,
    d2: zero,
  };
  const blank1: ISplitEdgeLoopJet1 = { p: zero, d1: zero };
  const lastCache2: Map<number, IAutoMovieConstructionBandEdge.ILoopJet> =
    new Map();
  const firstCache2: Map<number, IAutoMovieConstructionBandEdge.ILoopJet> =
    new Map();
  const lastCache1: Map<number, ISplitEdgeLoopJet1> = new Map();
  const firstCache1: Map<number, ISplitEdgeLoopJet1> = new Map();
  const readStrip1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = solidSurfaceJet1.get(strip);

  function displacement(
    on: IAutoMovieConstructionBandEdge.Loop,
    station: number,
    c: number,
    cache: Map<number, IAutoMovieConstructionBandEdge.ILoopJet>,
  ): ReturnType<IAutoMovieConstructionBandEdge.Loop> {
    const cached: IAutoMovieConstructionBandEdge.ILoopJet | undefined =
      cache.get(c);
    if (cached !== undefined) return { success: true, value: cached };
    const edgeJet: ReturnType<IAutoMovieConstructionBandEdge.Loop> = on(c);
    if (!edgeJet.success) return edgeJet;
    const original: ReturnType<IAutoMovieSolidSurface["jet"]> = strip.jet(
      station,
      c,
    );
    if (!original.success) return original;
    const value: IAutoMovieConstructionBandEdge.ILoopJet = {
      p: AutoMovieGeometrySolidVector.sub(edgeJet.value.p, original.value.p),
      d1: AutoMovieGeometrySolidVector.sub(edgeJet.value.d1, original.value.v),
      d2: AutoMovieGeometrySolidVector.sub(edgeJet.value.d2, original.value.vv),
    };
    if (
      (edgeJet.warnings === undefined || edgeJet.warnings.length === 0) &&
      (original.warnings === undefined || original.warnings.length === 0) &&
      Number.isFinite(c)
    ) {
      if (cache.size >= EDGE_CACHE_LIMIT) cache.clear();
      cache.set(c, value);
    }
    return { success: true, value };
  }

  function displacement1(
    on: (
      clock: number,
    ) => IAutoMovieResult<ISplitEdgeLoopJet1, IAutoMovieGeometryError, null>,
    station: number,
    c: number,
    cache: Map<number, ISplitEdgeLoopJet1>,
  ): IAutoMovieResult<ISplitEdgeLoopJet1, IAutoMovieGeometryError, null> {
    const cached: ISplitEdgeLoopJet1 | undefined = cache.get(c);
    if (cached !== undefined) return { success: true, value: cached };
    const edgeJet: IAutoMovieResult<
      ISplitEdgeLoopJet1,
      IAutoMovieGeometryError,
      null
    > = on(c);
    if (!edgeJet.success) return edgeJet;
    const original: IAutoMovieResult<
      ISolidSurfaceJet1,
      IAutoMovieGeometryError,
      null
    > = readStrip1 !== undefined
      ? readStrip1(station, c)
      : strip.jet(station, c);
    if (!original.success) return original;
    const value: ISplitEdgeLoopJet1 = {
      p: AutoMovieGeometrySolidVector.sub(edgeJet.value.p, original.value.p),
      d1: AutoMovieGeometrySolidVector.sub(edgeJet.value.d1, original.value.v),
    };
    if (
      (edgeJet.warnings === undefined || edgeJet.warnings.length === 0) &&
      (original.warnings === undefined || original.warnings.length === 0) &&
      Number.isFinite(c)
    ) {
      if (cache.size >= EDGE_CACHE_LIMIT) cache.clear();
      cache.set(c, value);
    }
    return { success: true, value };
  }

  const surface: IAutoMovieSolidSurface = {
    name: strip.name,
    orientation: strip.orientation,
    ...(strip.period === undefined ? {} : { period: strip.period }),
    ...(strip.domain === undefined ? {} : { domain: strip.domain }),
    jet(u: number, c: number): ReturnType<IAutoMovieSolidSurface["jet"]> {
      const read: ReturnType<IAutoMovieSolidSurface["jet"]> = strip.jet(u, c);
      if (!read.success) return read;
      const base: IAutoMovieSolidSurface.IJet = read.value;
      const s: number = u / length;
      const V: number = smootherstep(s);
      const V1: number = smootherstepRate(s) / length;
      const V2: number = smootherstepAcceleration(s) / (length * length);

      // Each edge's displacement onto its owner's curve; its weight vanishes with its first two derivatives at the other edge.
      const last: ReturnType<IAutoMovieConstructionBandEdge.Loop> =
        s === 0
          ? { success: true as const, value: blank }
          : displacement(edge, length, c, lastCache2);
      if (!last.success) return last;
      const first: ReturnType<IAutoMovieConstructionBandEdge.Loop> =
        start === undefined || s === 1
          ? { success: true as const, value: blank }
          : displacement(start, 0, c, firstCache2);
      if (!first.success) return first;
      const { p: D, d1: D1, d2: D2 }: IAutoMovieConstructionBandEdge.ILoopJet =
        last.value;
      const { p: A, d1: A1, d2: A2 }: IAutoMovieConstructionBandEdge.ILoopJet =
        first.value;
      return {
        ...read,
        value: {
          p: AutoMovieGeometrySolidVector.combine([
            [1, base.p],
            [V, D],
            [1 - V, A],
          ]),
          u: AutoMovieGeometrySolidVector.combine([
            [1, base.u],
            [V1, D],
            [-V1, A],
          ]),
          v: AutoMovieGeometrySolidVector.combine([
            [1, base.v],
            [V, D1],
            [1 - V, A1],
          ]),
          uu: AutoMovieGeometrySolidVector.combine([
            [1, base.uu],
            [V2, D],
            [-V2, A],
          ]),
          uv: AutoMovieGeometrySolidVector.combine([
            [1, base.uv],
            [V1, D1],
            [-V1, A1],
          ]),
          vv: AutoMovieGeometrySolidVector.combine([
            [1, base.vv],
            [V, D2],
            [1 - V, A2],
          ]),
        },
      };
    },
  };

  const activeEdge1: (
    c: number,
  ) => IAutoMovieResult<ISplitEdgeLoopJet1, IAutoMovieGeometryError, null> =
    edge1 ?? edge;
  const activeStart1:
    | ((
        c: number,
      ) => IAutoMovieResult<ISplitEdgeLoopJet1, IAutoMovieGeometryError, null>)
    | undefined = start1 ?? start;

  solidSurfaceJet1.set(
    surface,
    (
      u: number,
      c: number,
    ): IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> => {
      const read: IAutoMovieResult<
        ISolidSurfaceJet1,
        IAutoMovieGeometryError,
        null
      > = readStrip1 !== undefined ? readStrip1(u, c) : strip.jet(u, c);
      if (!read.success) return read;
      const base: ISolidSurfaceJet1 = read.value;
      const s: number = u / length;
      const V: number = smootherstep(s);
      const V1: number = smootherstepRate(s) / length;
      const last: IAutoMovieResult<
        ISplitEdgeLoopJet1,
        IAutoMovieGeometryError,
        null
      > =
        s === 0
          ? { success: true as const, value: blank1 }
          : displacement1(activeEdge1, length, c, lastCache1);
      if (!last.success) return last;
      const first: IAutoMovieResult<
        ISplitEdgeLoopJet1,
        IAutoMovieGeometryError,
        null
      > =
        activeStart1 === undefined || s === 1
          ? { success: true as const, value: blank1 }
          : displacement1(activeStart1, 0, c, firstCache1);
      if (!first.success) return first;
      const D: ConstructionSplitEdgeVec3 = last.value.p;
      const D1: ConstructionSplitEdgeVec3 = last.value.d1;
      const A: ConstructionSplitEdgeVec3 = first.value.p;
      const A1: ConstructionSplitEdgeVec3 = first.value.d1;
      return {
        ...read,
        value: {
          p: AutoMovieGeometrySolidVector.combine([
            [1, base.p],
            [V, D],
            [1 - V, A],
          ]),
          u: AutoMovieGeometrySolidVector.combine([
            [1, base.u],
            [V1, D],
            [-V1, A],
          ]),
          v: AutoMovieGeometrySolidVector.combine([
            [1, base.v],
            [V, D1],
            [1 - V, A1],
          ]),
        },
      };
    },
  );
  return surface;
}

const EDGE_CACHE_LIMIT: number = 256;
