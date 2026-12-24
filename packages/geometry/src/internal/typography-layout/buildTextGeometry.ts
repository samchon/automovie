import type {
  IAutoMovieBuildTextGeometry,
  IAutoMovieConstraintError,
  IAutoMovieGeometryError,
  IAutoMovieLayoutText,
  IAutoMovieRegionTriangulation,
  IAutoMovieResult,
  IAutoMovieTessellation,
} from "@automovie/interface";

import { triangulateRegion } from "../planar-region/triangulateRegion";
import type { IFontFace } from "./IFontFace";
import { fontFaces } from "./fontFaces";
import { layoutText } from "./layoutText";
import { regionsOfGlyph } from "./regionsOfGlyph";

export function buildTextGeometry(
  props: IAutoMovieBuildTextGeometry.IProps,
): IAutoMovieResult<IAutoMovieTessellation, IAutoMovieConstraintError | IAutoMovieGeometryError, IAutoMovieTessellation | null> {
  const { tolerance }: typeof props = props;
  if (tolerance <= 0)
    return { success: false, value: null, errors: [{
      domain: "constraint", kind: "range", severity: "error",
      path: "$input.tolerance", value: tolerance, expected: "A positive chord tolerance",
      reason: `Curve flattening tolerance must be positive, not ${tolerance}`,
      fix: "Supply the positive permitted distance from the glyph outline.",
    }] };
  const checked: ReturnType<typeof layoutText> = layoutText(props);
  const errors: (IAutoMovieConstraintError | IAutoMovieGeometryError)[] =
    checked.success ? [] : [...checked.errors];
  const layout: IAutoMovieLayoutText.IResult | null = checked.value;
  if (layout === null) return { success: false, value: null, errors };
  const faces: IFontFace[] = fontFaces(props);
  const shapes: Map<string, IAutoMovieRegionTriangulation[] | null> = new Map();
  const out: IAutoMovieTessellation = {
    positions: [],
    normals: [],
    indices: [],
  };
  for (const placed of layout.glyphs) {
    const key: string = `${placed.font},${placed.codePoint}`;
    let shape: IAutoMovieRegionTriangulation[] | null | undefined =
      shapes.get(key);
    if (shape === undefined) {
      const face: IFontFace = faces[placed.font]!;
      const { glyph, index } = face.glyphs.get(placed.codePoint)!;
      const path: string = `${face.path}.glyphs[${index}].contours`;
      const regions: ReturnType<typeof regionsOfGlyph> =
        regionsOfGlyph(glyph, face.scale, tolerance);
      if (!regions.success) {
        errors.push(...regions.errors.map(
          (error): IAutoMovieConstraintError => ({ ...error, path }),
        ));
        shapes.set(key, null);
        continue;
      }
      const firstError: number = errors.length;
      shape = [];
      for (const region of regions.value) {
        const triangulated: ReturnType<typeof triangulateRegion> =
          triangulateRegion(region.outer, region.holes ?? [], "polygon");
        if (triangulated.success) shape.push(triangulated.value);
        else
          errors.push(...triangulated.errors.map((
            error,
          ): IAutoMovieGeometryError => ({
            ...error, path,
            value: { glyph: glyph.codePoint, outline: error.value },
          })));
      }
      if (errors.length !== firstError) shape = null;
      shapes.set(key, shape);
    }
    if (shape === null) continue;
    for (const triangulation of shape) {
      const base: number = out.positions.length / 3;
      for (const point of triangulation.points) {
        out.positions.push(placed.x + point.x, placed.y + point.y, 0);
        out.normals.push(0, 0, 1);
      }
      for (const index of triangulation.triangles)
        out.indices.push(base + index);
    }
  }
  return errors.length === 0
    ? { success: true, value: out }
    : { success: false, value: out.indices.length === 0 ? null : out, errors };
}
