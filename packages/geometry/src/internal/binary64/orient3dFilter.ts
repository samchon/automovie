import { orient3dFilterScalars } from "./orient3dFilterScalars";

/** Read the determinant filter on packed vertices, with zero for undecided. */
export function orient3dFilter(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  d: readonly number[],
): number {
  return orient3dFilterScalars(
    a[0]!, a[1]!, a[2]!,
    b[0]!, b[1]!, b[2]!,
    c[0]!, c[1]!, c[2]!,
    d[0]!, d[1]!, d[2]!,
  );
}
