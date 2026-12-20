import { AutoMovieGeometrySolidVector as Vector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { ISplitEdgeLoopJet1 } from "../construction-split/ISplitEdgeLoopJet1";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidSurfaceJet1 } from "../solid-join/solidSurfaceJet1";
import type { ICarrySolidBlendRailCurve } from "./ICarrySolidBlendRailCurve";

/** Compose the owner's first-order (`D1`) jet with the boundary's chart curve. */
export function carrySolidBlendRailOn1(
  surface: IAutoMovieSolidSurface,
  curve: ICarrySolidBlendRailCurve,
): IAutoMovieResult<ISplitEdgeLoopJet1, IAutoMovieGeometryError, null> {
  const read1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = solidSurfaceJet1.get(surface);
  const sampled: IAutoMovieResult<
    ISolidSurfaceJet1,
    IAutoMovieGeometryError,
    null
  > =
    read1 !== undefined
      ? read1(curve.p[0], curve.p[1])
      : surface.jet(curve.p[0], curve.p[1]);
  if (!sampled.success) return sampled;
  const j: ISolidSurfaceJet1 = sampled.value;
  const [du, dv]: readonly [number, number] = curve.d1;
  return {
    ...sampled,
    value: {
      p: j.p,
      d1: Vector.combine([
        [du, j.u],
        [dv, j.v],
      ]),
    },
  };
}
