import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector as Vector } from "../../geometry/solid/AutoMovieCoreSolidVector";
import type { IConstructionPortBandJet1 } from "../construction-port/IConstructionPortBandJet1";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidSurfaceJet1 } from "../solid-join/solidSurfaceJet1";
import type { BlendRailRibbonReader1 } from "./BlendRailRibbonReader1";
import { CARRY_SOLID_BLEND_RAIL_EDGE_SHARE } from "./CARRY_SOLID_BLEND_RAIL_EDGE_SHARE";
import { carrySolidBlendRailWeight } from "./carrySolidBlendRailWeight";

/** First-order (`D1`) kept-side splice matching `carrySolidBlendRailSplice` bitwise on `(p, u, v)`. */
export function carrySolidBlendRailSplice1(
  strip: IAutoMovieSolidSurface,
  continuation: BlendRailRibbonReader1,
  u: number,
  c: number,
  s: number,
  sign: 1 | -1,
  length: number,
): IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> {
  const readStrip1:
    | ((
        station: number,
        phase: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = solidSurfaceJet1.get(strip);
  const base: IAutoMovieResult<
    ISolidSurfaceJet1,
    IAutoMovieGeometryError,
    null
  > = readStrip1 !== undefined ? readStrip1(u, c) : strip.jet(u, c);
  if (!base.success) return base;
  const carried: IAutoMovieResult<
    IConstructionPortBandJet1,
    IAutoMovieGeometryError,
    null
  > = continuation(s, c);
  if (!carried.success) return carried;
  const a: ISolidSurfaceJet1 = base.value;
  const b: IConstructionPortBandJet1 = carried.value;
  const slope: number = sign / length;
  const t: number = s / CARRY_SOLID_BLEND_RAIL_EDGE_SHARE;
  const ds: number = slope / CARRY_SOLID_BLEND_RAIL_EDGE_SHARE;
  const [w0, d1]: [number, number, number] = carrySolidBlendRailWeight(t);
  const w: number = 1 - w0;
  const w1: number = -d1 * ds;
  const d: AutoMovieVector3Tuple = Vector.sub(b.p, a.p);
  const dx: AutoMovieVector3Tuple = Vector.sub(Vector.scale(b.s, slope), a.u);
  const dc: AutoMovieVector3Tuple = Vector.sub(b.v, a.v);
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
    },
  };
}
