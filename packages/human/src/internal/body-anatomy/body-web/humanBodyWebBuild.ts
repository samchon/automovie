import type { IAutoMovieHumanWebColumns, IAutoMovieHumanWebCrests, IAutoMovieHumanWebInput, IAutoMovieHumanWebResult } from "@automovie/interface";
import type { AutoMovieHumanWebSurface } from "../../../generation/AutoMovieHumanWebSurface";
import { humanWebColumnsOf } from "../../attachment/web-columns/humanWebColumnsOf";
import { humanWebCrestOf } from "../web-crest/humanWebCrestOf";
import { humanWebMeshOf } from "../../attachment/web-mesh/humanWebMeshOf";
import { humanWebSurfaceOf } from "../../attachment/web-surface/humanWebSurfaceOf";

/**
 * Build the skin from the parent's ring to its children's sections: the
 * webs the ring parts at, every child's columns, the surface's laws, then
 * the mesh.
 */
export function humanBodyWebBuild(
  input: IAutoMovieHumanWebInput,
): IAutoMovieHumanWebResult {
  const crests: IAutoMovieHumanWebCrests = humanWebCrestOf(input);
  const columns: IAutoMovieHumanWebColumns = humanWebColumnsOf(
    input,
    crests,
  );
  const surface: AutoMovieHumanWebSurface.IPrepared = humanWebSurfaceOf(
    columns.rows,
    columns.crestRow,
  );

  return humanWebMeshOf(input, crests, columns, surface);
}
