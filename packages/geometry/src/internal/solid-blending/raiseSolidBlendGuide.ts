import { AutoMovieGeometryBinary64Operations } from "../../operations/AutoMovieGeometryBinary64Operations";
import { AutoMovieGeometrySolidVector as Vector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionJoin,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidBlendChain,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidSurfaceJet1 } from "../solid-join/solidSurfaceJet1";
import { raiseSolidBlendGuidePositive } from "./raiseSolidBlendGuidePositive";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Raise a blend's interior without altering either incident owner.
 *
 * Read the lowest traced contact in the guide's direction and use the two
 * rails at that clock to scale the target. Apply the lift at the centre and
 * taper it to zero through second order at both rails.
 */
export function raiseSolidBlendGuide(
  surface: IAutoMovieSolidSurface,
  blend: IAutoMovieSolidBlendChain.IBlend,
  guide: IAutoMovieConstructionJoin.IInteriorGuide,
): IAutoMovieResult<IAutoMovieSolidSurface | null, IAutoMovieGeometryError, null> {
  const direction: AutoMovieVector3Tuple | null = Vector.unit(guide.direction);
  if (direction === null || blend.curve.length === 0)
    return { success: true, value: null };
  let lowest: number = Infinity;
  let clock: number = 0;
  for (const [index, point] of blend.curve.entries()) {
    const height: number = Vector.dot(point, direction);
    if (height < lowest) {
      lowest = height;
      clock = (2 * Math.PI * index) / blend.curve.length;
    }
  }
  const span: number = blend.length;
  const readSurface1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = solidSurfaceJet1.get(surface);
  const last: IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> =
    readSurface1 !== undefined
      ? readSurface1(span, clock)
      : surface.jet(span, clock);
  if (!last.success) return last;
  const first: IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> =
    readSurface1 !== undefined ? readSurface1(0, clock) : surface.jet(0, clock);
  if (!first.success) return first;
  const chord: number = Vector.norm(Vector.sub(last.value.p, first.value.p));
  const lift: number = chord * guide.chordShare;
  // An overflowing chord gives no finite lift.
  if (lift <= 0 || lift === Infinity) return { success: true, value: null };
  const target: number = lowest + lift;
  const transition: number = lift / 5;
  const halfSpan: number = span / 2;
  const midCache2: Map<number, IAutoMovieSolidSurface.IJet> = new Map();
  const midCache1: Map<number, ISolidSurfaceJet1> = new Map();

  const move = (
    point: AutoMovieVector3Tuple,
    amount: number,
  ): AutoMovieVector3Tuple =>
    Vector.add(point, Vector.scale(direction, amount));

  const jet1 = (
    u: number,
    v: number,
  ): IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> => {
    const original: IAutoMovieResult<
      ISolidSurfaceJet1,
      IAutoMovieGeometryError,
      null
    > = readSurface1 !== undefined ? readSurface1(u, v) : surface.jet(u, v);
    if (!original.success || u <= 0 || u >= span) return original;
    let centre: ISolidSurfaceJet1;
    if (u === halfSpan) {
      centre = original.value;
    } else {
      const cached: ISolidSurfaceJet1 | undefined = midCache1.get(v);
      if (cached !== undefined) {
        centre = cached;
      } else {
        const middle: IAutoMovieResult<
          ISolidSurfaceJet1,
          IAutoMovieGeometryError,
          null
        > =
          readSurface1 !== undefined
            ? readSurface1(halfSpan, v)
            : surface.jet(halfSpan, v);
        if (!middle.success) return middle;
        centre = middle.value;
        if (
          (middle.warnings === undefined || middle.warnings.length === 0) &&
          Number.isFinite(v)
        ) {
          if (midCache1.size >= MID_CACHE_LIMIT) midCache1.clear();
          midCache1.set(v, {
            p: [centre.p[0], centre.p[1], centre.p[2]],
            u: [centre.u[0], centre.u[1], centre.u[2]],
            v: [centre.v[0], centre.v[1], centre.v[2]],
          });
        }
      }
    }
    const base: ISolidSurfaceJet1 = original.value;
    const deficit: number = target - Vector.dot(centre.p, direction);
    if (deficit <= 0) return original;
    const [rise, slope]: [number, number, number] = raiseSolidBlendGuidePositive(
      deficit,
      transition,
    );
    const v1: number = -Vector.dot(centre.v, direction);
    const s: number = u / span;
    const q: number = s * (1 - s);
    const q1: number = 1 - 2 * s;
    const taper: number = 64 * powBinary64(q, 3);
    const taper1: number = (192 * q * q * q1) / span;
    const along: number = slope * v1;
    return {
      success: true,
      value: {
        p: move(base.p, taper * rise),
        u: move(base.u, taper1 * rise),
        v: move(base.v, taper * along),
      },
    };
  };

  const jet: IAutoMovieSolidSurface["jet"] = (u, v) => {
    const original = surface.jet(u, v);
    if (!original.success || u <= 0 || u >= span) return original;
    let centre: IAutoMovieSolidSurface.IJet;
    if (u === halfSpan) {
      centre = original.value;
    } else {
      const cached: IAutoMovieSolidSurface.IJet | undefined = midCache2.get(v);
      if (cached !== undefined) {
        centre = cached;
      } else {
        const middle = surface.jet(halfSpan, v);
        if (!middle.success) return middle;
        centre = middle.value;
        if (
          (middle.warnings === undefined || middle.warnings.length === 0) &&
          Number.isFinite(v)
        ) {
          if (midCache2.size >= MID_CACHE_LIMIT) midCache2.clear();
          midCache2.set(v, {
            p: [centre.p[0], centre.p[1], centre.p[2]],
            u: [centre.u[0], centre.u[1], centre.u[2]],
            v: [centre.v[0], centre.v[1], centre.v[2]],
            uu: [centre.uu[0], centre.uu[1], centre.uu[2]],
            uv: [centre.uv[0], centre.uv[1], centre.uv[2]],
            vv: [centre.vv[0], centre.vv[1], centre.vv[2]],
          });
        }
      }
    }
    const base = original.value;
    const deficit: number = target - Vector.dot(centre.p, direction);
    if (deficit <= 0) return original;
    const [rise, slope, curvature] = raiseSolidBlendGuidePositive(
      deficit,
      transition,
    );
    const v1: number = -Vector.dot(centre.v, direction);
    const v2: number = -Vector.dot(centre.vv, direction);
    const s: number = u / span;
    const q: number = s * (1 - s);
    const q1: number = 1 - 2 * s;
    const taper: number = 64 * powBinary64(q, 3);
    const taper1: number = (192 * q * q * q1) / span;
    const taper2: number = (384 * q * (q1 * q1 - q)) / (span * span);
    const along: number = slope * v1;
    return {
      success: true,
      value: {
        p: move(base.p, taper * rise),
        u: move(base.u, taper1 * rise),
        v: move(base.v, taper * along),
        uu: move(base.uu, taper2 * rise),
        uv: move(base.uv, taper1 * along),
        vv: move(base.vv, taper * (curvature * v1 * v1 + slope * v2)),
      },
    };
  };
  const guided: IAutoMovieSolidSurface = {
    ...surface,
    jet,
    point: (u, v) => {
      const sample: ReturnType<typeof jet1> = jet1(u, v);
      return sample.success ? { success: true, value: sample.value.p } : sample;
    },
  };
  solidSurfaceJet1.set(guided, jet1);
  return {
    success: true,
    value: guided,
  };
}

const MID_CACHE_LIMIT: number = 256;
