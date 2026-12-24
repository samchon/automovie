import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";


/** Copy a surface jet's vectors. */
export function copySolidSurfaceJet(
  value: IAutoMovieSolidSurface.IJet | null,
): IAutoMovieSolidSurface.IJet | null {
  return value === null
    ? null
    : {
        p: [...value.p],
        u: [...value.u],
        v: [...value.v],
        uu: [...value.uu],
        uv: [...value.uv],
        vv: [...value.vv],
      };
}
