import type {
  IAutoMovieBuildTextGeometry,
  IAutoMovieFontGlyph,
  IAutoMovieLayoutText,
  IAutoMoviePlanarRegion,
  IAutoMovieRegionTriangulation,
  IAutoMovieTessellation,
} from "@automovie/interface";

import { readGeometryFailureReason } from "../geometry-result/readGeometryFailureReason";
import { triangulateRegion } from "../planar-region/triangulateRegion";
import { TOLERANCE } from "./TOLERANCE";
import { layoutText } from "./layoutText";
import { regionsOfGlyph } from "./regionsOfGlyph";

export function buildTextGeometry(
  props: IAutoMovieBuildTextGeometry.IProps,
): IAutoMovieTessellation {
  const tolerance: number = props.tolerance ?? TOLERANCE;
  const layout: IAutoMovieLayoutText.IResult = layoutText(props);
  const glyphs: Map<number, IAutoMovieFontGlyph> = new Map(
    props.font.glyphs.map(
      (glyph: IAutoMovieFontGlyph): [number, IAutoMovieFontGlyph] => [
        glyph.codePoint,
        glyph,
      ],
    ),
  );
  const shapes: Map<number, IAutoMovieRegionTriangulation[]> = new Map();
  const out: IAutoMovieTessellation = {
    positions: [],
    normals: [],
    indices: [],
  };
  for (const placed of layout.glyphs) {
    let shape: IAutoMovieRegionTriangulation[] | undefined = shapes.get(
      placed.codePoint,
    );
    if (shape === undefined) {
      const glyph: IAutoMovieFontGlyph = glyphs.get(placed.codePoint)!;
      shape = regionsOfGlyph(glyph, layout.scale, tolerance).map(
        (region: IAutoMoviePlanarRegion): IAutoMovieRegionTriangulation => {
          try {
            const triangulated = triangulateRegion(region.outer, region.holes ?? [], "polygon");
            if (!triangulated.success)
              throw new Error(readGeometryFailureReason(triangulated));
            return triangulated.value;
          } catch (error) {
            throw new Error(
              `Glyph U+${glyph.codePoint.toString(16).toUpperCase().padStart(4, "0")} "${String.fromCodePoint(glyph.codePoint)}" cannot be triangulated: ${(error as Error).message}`,
              { cause: error },
            );
          }
        },
      );
      shapes.set(placed.codePoint, shape);
    }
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
  return out;
}
