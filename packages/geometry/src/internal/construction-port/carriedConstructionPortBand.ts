import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidSurfaceJet1 } from "../solid-join/solidSurfaceJet1";

export function carriedConstructionPortBand(
  band: IAutoMovieSolidSurface,
  shaped: IAutoMovieSolidSurface,
  plain: IAutoMovieSolidSurface,
): IAutoMovieSolidSurface {
  const readBand1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = solidSurfaceJet1.get(band);
  const readShaped1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = solidSurfaceJet1.get(shaped);
  const readPlain1:
    | ((
        u: number,
        v: number,
      ) => IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null>)
    | undefined = solidSurfaceJet1.get(plain);
  const surface: IAutoMovieSolidSurface = {
    ...band,
    jet: (u, c) => {
      const current = band.jet(u, c);
      if (!current.success) return current;
      const modified = shaped.jet(u, c);
      if (!modified.success) return modified;
      const original = plain.jet(u, c);
      if (!original.success) return original;
      const a = current.value;
      const b = modified.value;
      const e = original.value;
      /** Sum `x + y - z`. */
      function sum(
        x: AutoMovieVector3Tuple,
        y: AutoMovieVector3Tuple,
        z: AutoMovieVector3Tuple,
      ): AutoMovieVector3Tuple {
        return AutoMovieGeometrySolidVector.combine([
          [1, x],
          [1, y],
          [-1, z],
        ]);
      }
      return {
        success: true,
        value: {
          p: sum(a.p, b.p, e.p),
          u: sum(a.u, b.u, e.u),
          v: sum(a.v, b.v, e.v),
          uu: sum(a.uu, b.uu, e.uu),
          uv: sum(a.uv, b.uv, e.uv),
          vv: sum(a.vv, b.vv, e.vv),
        },
      };
    },
  };
  solidSurfaceJet1.set(
    surface,
    (
      u: number,
      c: number,
    ): IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> => {
      const current: IAutoMovieResult<
        ISolidSurfaceJet1,
        IAutoMovieGeometryError,
        null
      > = readBand1 !== undefined ? readBand1(u, c) : band.jet(u, c);
      if (!current.success) return current;
      const modified: IAutoMovieResult<
        ISolidSurfaceJet1,
        IAutoMovieGeometryError,
        null
      > = readShaped1 !== undefined ? readShaped1(u, c) : shaped.jet(u, c);
      if (!modified.success) return modified;
      const original: IAutoMovieResult<
        ISolidSurfaceJet1,
        IAutoMovieGeometryError,
        null
      > = readPlain1 !== undefined ? readPlain1(u, c) : plain.jet(u, c);
      if (!original.success) return original;
      const a: ISolidSurfaceJet1 = current.value;
      const b: ISolidSurfaceJet1 = modified.value;
      const e: ISolidSurfaceJet1 = original.value;
      function sum(
        x: AutoMovieVector3Tuple,
        y: AutoMovieVector3Tuple,
        z: AutoMovieVector3Tuple,
      ): AutoMovieVector3Tuple {
        return AutoMovieGeometrySolidVector.combine([
          [1, x],
          [1, y],
          [-1, z],
        ]);
      }
      return {
        success: true,
        value: {
          p: sum(a.p, b.p, e.p),
          u: sum(a.u, b.u, e.u),
          v: sum(a.v, b.v, e.v),
        },
      };
    },
  );
  return surface;
}
