import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";


/*
 * Existing kernel consumers make the second coordinate periodic; all mixed
 * orders stay exact.
 */
export function constructionKnownPortTranspose(
  value: IAutoMovieSolidSurface.IJet,
): IAutoMovieSolidSurface.IJet {
  return {
    p: value.p,
    u: value.v,
    v: value.u,
    uu: value.vv,
    uv: value.uv,
    vv: value.uu,
  };
}
