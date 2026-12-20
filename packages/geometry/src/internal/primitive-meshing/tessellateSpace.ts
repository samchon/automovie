import type {
  IAutoMovieHeightRule,
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieTessellation,
} from "@automovie/interface";

import type { IGroundDrawing } from "../graded-ground/IGroundDrawing";
import { prepareGroundTriangles } from "../graded-ground/prepareGroundTriangles";
import { canonicalize } from "../canonical-json/canonicalize";
import { tessellateSurface } from "./tessellateSurface";

/**
 * Draw every surface of a space, as {@link tessellateSurface} draws each alone.
 *
 * A graded rule is prepared once for all the surfaces that state it, whether
 * they hold one rule object or, read back from a file, equal copies of it; the
 * rules are grouped by canonical value for this
 * call only.
 *
 * @returns One mesh per surface in order, `null` where its footprint encloses
 *   no area.
 * @throws {Error} If a graded rule's tolerance takes too many triangles.
 */
export function tessellateSpace(
  space: IAutoMovieSpace,
): (IAutoMovieTessellation | null)[] {
  const drawings: Map<string, IGroundDrawing> = new Map();
  return space.surfaces.map(
    (surface: IAutoMovieSurface): IAutoMovieTessellation | null => {
      if (surface.height?.kind !== "graded") return tessellateSurface(surface);
      const rule: IAutoMovieHeightRule.IGraded = surface.height;
      const key: string = canonicalize(rule);
      let drawing: IGroundDrawing | undefined = drawings.get(key);
      if (drawing === undefined) {
        drawing = prepareGroundTriangles(rule);
        drawings.set(key, drawing);
      }
      return tessellateSurface(surface, drawing);
    },
  );
}
