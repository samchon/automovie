import { binary64SumProductsSign } from "../binary64/binary64SumProductsSign";

/**
 * Keep the planes of one direction that reach least far: one, or several that
 * coincide. Lengths of the directions may differ; the comparison is exact.
 */
export function tightestSupportPlanes(
  planes: readonly number[],
  normals: readonly (readonly [number, number])[],
  offsets: readonly number[],
): number[] {
  let kept: number[] = [];
  for (const plane of planes) {
    const best: number | undefined = kept[0];
    if (best === undefined) {
      kept = [plane];
      continue;
    }
    // Parallel directions share the sign of their larger component.
    const a: readonly [number, number] = normals[plane]!;
    const b: readonly [number, number] = normals[best]!;
    const axis: 0 | 1 = Math.abs(a[0]) >= Math.abs(a[1]) ? 0 : 1;
    const farther: number =
      Math.sign(a[axis]) *
      binary64SumProductsSign([
        [offsets[plane]!, b[axis]], [-offsets[best]!, a[axis]],
      ])!;
    if (farther === 0) kept.push(plane);
    else if (farther < 0) kept = [plane];
  }
  return kept;
}
