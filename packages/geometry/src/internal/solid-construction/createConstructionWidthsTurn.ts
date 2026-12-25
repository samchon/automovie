import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieConstructionWidths } from "../../geometry/construction/IAutoMovieConstructionWidths";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { acosBinary64 } from "../binary64/binary64Operations";

/*
 * The turn between the outward normals of the result's two faces at a traced
 * point: the host's outward normal and the part's, turned inward for a diff.
 * Parameter curve: The traced curve and its sides.
 * Parameter p: The point.
 * Returns: The angle, radians in `[0, pi]`.
 */
export function createConstructionWidthsTurn(
  curve: IAutoMovieConstructionWidths.ITraced,
  p: IAutoMovieSolidIntersection.IPoint,
): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
  const face: IAutoMovieSolidSurface = curve.host.faces[p.face]!;
  const readHostJet1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = face.jet1;
  const readPartJet1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = curve.part.jet1;
  const host: IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> =
    readHostJet1 !== undefined
      ? readHostJet1(p.y, p.theta)
      : face.jet(p.y, p.theta);
  if (!host.success) return host;
  const part: IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> =
    readPartJet1 !== undefined
      ? readPartJet1(p.s, p.phi)
      : curve.part.jet(p.s, p.phi);
  if (!part.success) return part;
  const h: ISolidSurfaceJet1 = host.value;
  const q: ISolidSurfaceJet1 = part.value;
  const nh: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    AutoMovieGeometrySolidVector.cross(h.u, h.v),
    face.orientation,
  );
  const np: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    AutoMovieGeometrySolidVector.cross(q.u, q.v),
    curve.part.orientation * (curve.diff ? -1 : 1),
  );
  const c: number = AutoMovieGeometrySolidVector.dot(nh, np) /
    (AutoMovieGeometrySolidVector.norm(nh) *
    AutoMovieGeometrySolidVector.norm(np));
  return { success: true, value: acosBinary64(Math.max(-1, Math.min(1, c))) };
}
