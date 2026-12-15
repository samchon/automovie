import type {
  IAutoMovieHumanWebColumns,
  IAutoMovieHumanWebCrests,
  IAutoMovieHumanWebInput,
  IAutoMovieHumanWebResult,
} from "@automovie/interface";

import { humanWebMeshOf } from "../../internal/attachment/web-mesh/humanWebMeshOf";
import type { AutoMovieHumanWebSurface } from "./AutoMovieHumanWebSurface";

/**
 * The last stage of a web's build: the surface's vertices and cells in the
 * body's mesh. The lips and crest of every web are vertices shared by its two
 * children; each child's columns follow, each column's rows from the parent's
 * ring to the child's section, blended from the saddle's chart to the plain
 * column over a few margin radii; the cells run between neighbouring columns,
 * none between a web's two pinch columns, which part above the crest and are
 * one below it.
 */
export namespace AutoMovieHumanWebMesh {
  /** Write the vertices and cells into the body's mesh.
   *
   * @param input What the web needs from the surface being built.
   * @param crests The first stage's webs.
   * @param columns The second stage's children and rows.
   * @param surface The third stage's laws. */
  export function of(
    input: IAutoMovieHumanWebInput,
    crests: IAutoMovieHumanWebCrests,
    columns: IAutoMovieHumanWebColumns,
    surface: AutoMovieHumanWebSurface.IPrepared,
  ): IAutoMovieHumanWebResult {
    return humanWebMeshOf(input, crests, columns, surface);
  }
}
