import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";

export function carriedConstructionPortBand(
  band: IAutoMovieSolidSurface,
  shaped: IAutoMovieSolidSurface,
  plain: IAutoMovieSolidSurface,
): IAutoMovieSolidSurface {
  return {
    ...band,
    jet: (u: number, c: number): IAutoMovieSolidSurface.IJet => {
      const [a, b, e]: [
        IAutoMovieSolidSurface.IJet,
        IAutoMovieSolidSurface.IJet,
        IAutoMovieSolidSurface.IJet,
      ] = [band.jet(u, c), shaped.jet(u, c), plain.jet(u, c)];
      /** Sum `x + y - z`. */
      function sum(x: AutoMovieVector3Tuple, y: AutoMovieVector3Tuple, z: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
        return AutoMovieEngineSolidVector.combine([
          [1, x],
          [1, y],
          [-1, z],
        ]);
      }
      return {
        p: sum(a.p, b.p, e.p),
        u: sum(a.u, b.u, e.u),
        v: sum(a.v, b.v, e.v),
        uu: sum(a.uu, b.uu, e.uu),
        uv: sum(a.uv, b.uv, e.uv),
        vv: sum(a.vv, b.vv, e.vv),
      };
    },
  };
}
