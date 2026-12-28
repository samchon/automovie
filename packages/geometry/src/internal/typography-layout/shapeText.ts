import type {
  IAutoMovieBuildTextGeometry,
  IAutoMovieConstraintError,
  IAutoMovieGeometryError,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IFontFace } from "./IFontFace";
import { fontFaces } from "./fontFaces";
import { layoutText } from "./layoutText";
import { regionsOfGlyph } from "./regionsOfGlyph";

/**
 * Set a text and form the ink of each of its glyphs, once for all places at
 * which the glyph stands.
 *
 * A glyph that cannot be formed is left out at every place and told once. All
 * others are set.
 */
export function shapeText<Form>(
  props: IAutoMovieBuildTextGeometry.IProps,
  form: (
    region: IAutoMoviePlanarRegion,
  ) => IAutoMovieResult<Form, IAutoMovieGeometryError, null>,
): {
  readonly placed: readonly {
    readonly x: number;
    readonly y: number;
    readonly forms: readonly Form[];
  }[];
  readonly errors: readonly (
    | IAutoMovieConstraintError
    | IAutoMovieGeometryError
  )[];
} {
  const { tolerance }: IAutoMovieBuildTextGeometry.IProps = props;
  if (tolerance <= 0)
    return {
      placed: [],
      errors: [
        {
          domain: "constraint",
          kind: "range",
          severity: "error",
          path: "$input.tolerance",
          value: tolerance,
          expected: "A positive chord tolerance",
          reason: `Curve flattening tolerance must be positive, not ${tolerance}`,
          fix: "Supply the positive permitted distance from the glyph outline.",
        },
      ],
    };
  const faces: readonly IFontFace[] = fontFaces(props);
  const layout: ReturnType<typeof layoutText> = layoutText(props, faces);
  const errors: (IAutoMovieConstraintError | IAutoMovieGeometryError)[] =
    layout.success ? [] : [...layout.errors];
  const known: Map<string, readonly Form[]> = new Map();
  const placed: { x: number; y: number; forms: readonly Form[] }[] = [];
  for (const { font, codePoint, x, y } of layout.value?.glyphs ?? []) {
    const key: string = `${font},${codePoint}`;
    const forms: readonly Form[] =
      known.get(key) ?? formGlyph(faces[font]!, codePoint);
    known.set(key, forms);
    if (forms.length !== 0) placed.push({ x, y, forms });
  }
  return { placed, errors };

  function formGlyph(face: IFontFace, codePoint: number): readonly Form[] {
    const { glyph, index } = face.glyphs.get(codePoint)!;
    const path: string = `${face.path}.glyphs[${index}].contours`;
    const regions: ReturnType<typeof regionsOfGlyph> = regionsOfGlyph(
      glyph,
      face.scale,
      tolerance,
    );
    if (!regions.success) {
      errors.push(...regions.errors.map((error) => ({ ...error, path })));
      return [];
    }
    const forms: Form[] = [];
    let whole: boolean = true;
    for (const region of regions.value) {
      const formed = form(region);
      if (formed.success) forms.push(formed.value);
      else {
        whole = false;
        errors.push(
          ...formed.errors.map((error) => ({
            ...error,
            path,
            value: { glyph: codePoint, outline: error.value },
          })),
        );
      }
    }
    return whole ? forms : [];
  }
}
