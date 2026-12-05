import type { IAutoMovieConicFieldJet, IAutoMovieConicHermite, IAutoMovieViewConic, IAutoMovieViewSectionField } from "@automovie/interface";

/**
 * Check source data against its copied numeric geometry.
 *
 * `null` certifies this metadata check, not pole regularity or derivative
 * accuracy.
 */
export function validate(
  prepared: IAutoMovieViewSectionField.IPrepared,
): string | null {
  if (
    prepared === null ||
    !prepared.success ||
    prepared.source === undefined ||
    prepared.geometry === undefined ||
    prepared.source === null ||
    prepared.geometry === null
  )
    return "The section field has no explicit source and numeric preparation.";
  const source: IAutoMovieViewConic.ICurve<IAutoMovieConicFieldJet.IJet> = prepared.source;
  const geometry: IAutoMovieViewConic.ICurve = prepared.geometry;
  if (source.failure !== null || geometry.failure !== null)
    return source.failure ?? geometry.failure;
  if (source.quarters.length !== 4 || geometry.quarters.length !== 4)
    return "The section field requires four explicit source and numeric quarters.";
  for (let q: number = 0; q < 4; q++) {
    const a: IAutoMovieViewConic.IQuarter<IAutoMovieConicFieldJet.IJet> | undefined =
      source.quarters[q];
    const b: IAutoMovieViewConic.IQuarter | undefined = geometry.quarters[q];
    if (
      a === undefined ||
      b === undefined ||
      a === null ||
      b === null ||
      a.extents.length !== 2 ||
      b.extents.length !== 2 ||
      !same(a.extents[0], b.extents[0]) ||
      !same(a.extents[1], b.extents[1]) ||
      !same(a.shoulder, b.shoulder) ||
      b.extents[0] <= 0 ||
      b.extents[1] <= 0 ||
      b.shoulder <= 0 ||
      b.shoulder >= 1 ||
      a.guides.length !== 2 ||
      b.guides.length !== 2 ||
      a.curvatures.length !== 2 ||
      b.curvatures.length !== 2 ||
      !same(a.guides[0], b.guides[0]) ||
      !same(a.guides[1], b.guides[1]) ||
      !same(a.curvatures[0], b.curvatures[0]) ||
      !same(a.curvatures[1], b.curvatures[1]) ||
      !patchMatches(a.start, b.start) ||
      !patchMatches(a.end, b.end)
    )
      return `The section field's source and numeric quarter ${q} are malformed or differ.`;
  }
  return null;
}

/** Compare one explicit tuple primal with the numeric snapshot. */
function same(value: IAutoMovieConicFieldJet.IJet, numeric: number): boolean {
  return value[0] === numeric;
}

/** Check the control and weight snapshot, ignoring unused Hessians. */
function patchMatches(
  a: IAutoMovieConicHermite.IPatch<IAutoMovieConicFieldJet.IJet> | null,
  b: IAutoMovieConicHermite.IPatch | null,
): boolean {
  if (a === null || b === null) return a === null && b === null;
  if (
    a === undefined ||
    b === undefined ||
    a.angle !== b.angle ||
    !same(a.extent, b.extent) ||
    !same(a.deficit, b.deficit) ||
    !same(a.height, b.height) ||
    !same(a.native, b.native) ||
    !same(a.curvature, b.curvature) ||
    a.points.length !== 4 ||
    b.points.length !== 4 ||
    a.weights.length !== 4 ||
    b.weights.length !== 4
  )
    return false;
  for (let i: number = 0; i < 4; i++) {
    const point: readonly [IAutoMovieConicFieldJet.IJet, IAutoMovieConicFieldJet.IJet] | undefined = a.points[i];
    const numeric: readonly [number, number] | undefined = b.points[i];
    if (
      point === undefined ||
      numeric === undefined ||
      point.length !== 2 ||
      numeric.length !== 2 ||
      !same(point[0], numeric[0]) ||
      !same(point[1], numeric[1]) ||
      !same(a.weights[i], b.weights[i]!)
    )
      return false;
  }
  return true;
}
