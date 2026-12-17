import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

/**
 * Numeric family controls form a binding, independently of display density/features.
 */
export function equalHumanNativeSourceControls(
  a: IAutoMovieHumanConicLoft.IFamily,
  b: IAutoMovieHumanConicLoft.IFamily,
): boolean {
  const left: IAutoMovieHumanConicLoft.ICurvatureMatch | undefined = a.curvatureMatch;
  const right: IAutoMovieHumanConicLoft.ICurvatureMatch | undefined = b.curvatureMatch;
  return (left === right || (left !== undefined && right !== undefined &&
    left.anchor === right.anchor && sameNumbers(left.stations, right.stations))) &&
    (a.values === b.values || (a.values.length === b.values.length &&
      a.values.every((row: number[], f: number): boolean => sameNumbers(row, b.values[f]!)))) &&
    sameNumbers(a.knots, b.knots) &&
    sameLayout(a.layout, b.layout);
}

/** Least shoulders in any of the layout's accepted spellings. */
type Least = NonNullable<IAutoMovieHumanConicSection.ILayout["least"]>;

/** Same anchors in the same order, the same mirroring and the same least shoulders. */
function sameLayout(
  a: IAutoMovieHumanConicSection.ILayout,
  b: IAutoMovieHumanConicSection.ILayout,
): boolean {
  return a === b || (
    a.mirror === b.mirror &&
    a.anchors.length === b.anchors.length &&
    a.anchors.every((anchor, k: number): boolean => sameAnchor(anchor, b.anchors[k]!)) &&
    sameLeast(a.least, b.least)
  );
}

/** Every declared anchor field equal; an absent field matches only an absent one. */
function sameAnchor(
  a: IAutoMovieHumanConicSection.IAnchor,
  b: IAutoMovieHumanConicSection.IAnchor,
): boolean {
  return a.kind === b.kind && a.mid === b.mid && a.guide === b.guide &&
    a.level === b.level && a.feature === b.feature && a.pick === b.pick &&
    a.window?.[0] === b.window?.[0] && a.window?.[1] === b.window?.[1];
}

/** The same least-shoulder spelling with the same shoulders. */
function sameLeast(a: Least | undefined, b: Least | undefined): boolean {
  if (
    a === undefined ||
    b === undefined ||
    typeof a === "number" ||
    typeof b === "number"
  )
    return a === b;
  if (!("type" in a) || !("type" in b))
    return !("type" in a) && !("type" in b) && sameNumbers(a, b);
  return a.type === "uniform"
    ? b.type === "uniform" && a.shoulder === b.shoulder
    : b.type === "perArc" && sameNumbers(a.shoulders, b.shoulders);
}

/** Equal numeric rows entry by entry. */
function sameNumbers(a: readonly number[], b: readonly number[]): boolean {
  return a === b ||
    (a.length === b.length &&
    a.every((
    v: number,
    k: number,
  ): boolean => v === b[k]));
}
