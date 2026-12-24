import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector as Vector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import { smootherstepJet } from "../unit-step/smootherstepJet";
import type { BlendRailRibbonReader } from "./BlendRailRibbonReader";
import { CARRY_SOLID_BLEND_RAIL_EDGE_SHARE } from "./CARRY_SOLID_BLEND_RAIL_EDGE_SHARE";

/** Blend the kept-side continuation into the strip before its middle. */
export function carrySolidBlendRailSplice(
  strip: IAutoMovieSolidSurface,
  continuation: BlendRailRibbonReader,
  u: number,
  c: number,
  s: number,
  sign: 1 | -1,
  length: number,
): IAutoMovieResult<IAutoMovieSolidSurface.IJet, IAutoMovieGeometryError, null> {
  const base = strip.jet(u, c);
  if (!base.success) return base;
  const carried = continuation(s, c);
  if (!carried.success) return carried;
  const a = base.value;
  const b = carried.value;
  const slope: number = sign / length;
  const t: number = s / CARRY_SOLID_BLEND_RAIL_EDGE_SHARE;
  const ds: number = slope / CARRY_SOLID_BLEND_RAIL_EDGE_SHARE;
  const [w0, d1, d2] = smootherstepJet(t);
  const w: number = 1 - w0;
  const w1: number = -d1 * ds;
  const w2: number = -d2 * ds * ds;
  const d = Vector.sub(b.p, a.p);
  const dx = Vector.sub(Vector.scale(b.s, slope), a.u);
  const dc = Vector.sub(b.v, a.v);
  return {
    success: true,
    value: {
      p: Vector.combine([
        [1, a.p],
        [w, d],
      ]),
      u: Vector.combine([
        [1, a.u],
        [w, dx],
        [w1, d],
      ]),
      v: Vector.combine([
        [1, a.v],
        [w, dc],
      ]),
      uu: Vector.combine([
        [1 - w, a.uu],
        [w * slope * slope, b.ss],
        [2 * w1, dx],
        [w2, d],
      ]),
      uv: Vector.combine([
        [1 - w, a.uv],
        [w * slope, b.sv],
        [w1, dc],
      ]),
      vv: Vector.combine([
        [1 - w, a.vv],
        [w, b.vv],
      ]),
    },
  };
}
