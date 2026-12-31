import type {
  IAutoMovieBuildTextGeometry,
  IAutoMovieConstraintError,
  IAutoMovieGeometryError,
  IAutoMoviePlanarRegion,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import { CODE_POINT_COUNT } from "./CODE_POINT_COUNT";
import type { IFontFace } from "./IFontFace";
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
  let faces: readonly IFontFace[] = [];
  const layout: ReturnType<typeof layoutText> = layoutText(props, (prepared) => {
    faces = prepared;
  });
  const errors: (IAutoMovieConstraintError | IAutoMovieGeometryError)[] =
    layout.success ? [] : [...layout.errors];
  const instances = layout.value?.glyphs ?? [];
  let extent: number = 0;
  for (const { x, y } of instances) extent = Math.max(extent, Math.abs(x), Math.abs(y));
  // One local form serves every occurrence. For unusually large offsets
  // inspect the rounding actually incurred instead of rejecting the text.
  const translation: number = extent === 0 ? 0 : 4 * (Number.EPSILON * extent + Number.MIN_VALUE);
  const reserve: number = Math.min(tolerance / 4, translation);
  const known = new Map<number, readonly Form[]>();
  const outlines = translation > reserve || extent > Number.MAX_VALUE / 2
    ? new Map<number, readonly IAutoMoviePlanarRegion[]>()
    : undefined;
  const placed: { x: number; y: number; forms: readonly Form[] }[] = [];
  for (const { font, codePoint, x, y } of instances) {
    const key: number = font * CODE_POINT_COUNT + codePoint;
    let forms: readonly Form[] | undefined = known.get(key);
    if (forms === undefined) {
      forms = formGlyph(faces[font]!, codePoint, key);
      known.set(key, forms);
    }
    if (forms.length === 0) continue;
    if (outlines &&
        outlines.get(key)!.some(({ outer, holes }) => !fits(outer) || holes?.some((ring) => !fits(ring)))) {
      errors.push({
        domain: "constraint",
        kind: "range",
        severity: "error",
        path: "$input.tolerance",
        value: { codePoint, x, y, tolerance },
        expected: "An outline representable within the chord tolerance at this position",
        reason: "Rounding a translated glyph vertex exceeds the placement allowance.",
        fix: "Move the lettering closer to the origin or increase its chord tolerance.",
      });
      continue;
    }
    placed.push({ x, y, forms });

    function fits(ring: readonly IAutoMovieVector2[]): boolean {
      return ring.every((p, i) => {
        const next = ring[(i + 1) % ring.length]!;
        return residual(p.x, x) <= reserve / 2 && residual(p.y, y) <= reserve / 2 &&
          (p.x + x !== next.x + x || p.y + y !== next.y + y);
      });
    }
  }
  return { placed, errors };

  function formGlyph(face: IFontFace, codePoint: number, key: number): readonly Form[] {
    const { glyph, index } = face.glyphs.get(codePoint)!;
    const path: string = `${face.path}.glyphs[${index}].contours`;
    const regions: ReturnType<typeof regionsOfGlyph> = regionsOfGlyph(
      glyph,
      face.scale,
      tolerance,
      reserve,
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
    if (whole) outlines?.set(key, regions.value);
    return whole ? forms : [];
  }
}

/** FastTwoSum recovers the exact low part of a representable sum. */
function residual(a: number, b: number): number {
  const sum: number = a + b;
  if (Math.abs(sum) === Infinity) return Infinity;
  return Math.abs(Math.abs(a) >= Math.abs(b) ? (a - sum) + b : (b - sum) + a);
}
