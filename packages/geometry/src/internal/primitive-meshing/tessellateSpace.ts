import type {
  IAutoMovieGeometryError,
  IAutoMovieHeightRule,
  IAutoMovieResult,
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieTessellation,
} from "@automovie/interface";

import { canonicalize } from "../canonical-json/canonicalize";
import type { IGroundDrawing } from "../graded-ground/IGroundDrawing";
import { prepareGroundTriangles } from "../graded-ground/prepareGroundTriangles";
import { tessellateSurface } from "./tessellateSurface";

/**
 * Draw every surface of a space, as {@link tessellateSurface} draws each alone.
 *
 * A graded rule is prepared once for all the surfaces that state it, whether
 * they hold one rule object or, read back from a file, equal copies of it; the
 * rules are grouped by canonical value for this
 * call only.
 *
 * @returns One answer per surface in order, with its mesh as far as it has one.
 *   The paths of its findings begin at the space.
 */
export function tessellateSpace(
  space: IAutoMovieSpace,
): IAutoMovieResult<IAutoMovieTessellation, IAutoMovieGeometryError, IAutoMovieTessellation | null>[] {
  const drawings: Map<string, IGroundDrawing> = new Map();
  return space.surfaces.map(
    (
      surface: IAutoMovieSurface,
      at: number,
    ): ReturnType<typeof tessellateSurface> => {
      const drawn: ReturnType<typeof tessellateSurface> = draw(surface);
      return drawn.success ? drawn : {
        ...drawn,
        errors: drawn.errors.map((
          error: IAutoMovieGeometryError,
        ): IAutoMovieGeometryError =>
          ({ ...error, path: `$input.surfaces[${at}]${error.path.slice("$input".length)}` })),
      };
    },
  );

  function draw(
    surface: IAutoMovieSurface,
  ): ReturnType<typeof tessellateSurface> {
    if (surface.height.kind !== "graded") return tessellateSurface(surface);
    const rule: IAutoMovieHeightRule.IGraded = surface.height;
    const key: string = canonicalize(rule);
    let drawing: IGroundDrawing | undefined = drawings.get(key);
    if (drawing === undefined) {
      drawing = prepareGroundTriangles(rule);
      drawings.set(key, drawing);
    }
    return tessellateSurface(surface, drawing);
  }
}
