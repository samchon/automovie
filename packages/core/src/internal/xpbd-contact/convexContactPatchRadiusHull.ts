import type { IContactPatchRadiusFlat } from "./IContactPatchRadiusFlat";
import { walkPatchHull } from "./walkPatchHull";

/**
 * The convex hull of plane points, counterclockwise from the lowest `u` then
 * `v`, collinear and repeated points dropped (Andrew's monotone chain, 1979):
 * one point for coincident points, two for collinear ones.
 */
export function convexContactPatchRadiusHull(
  points: readonly IContactPatchRadiusFlat[],
): IContactPatchRadiusFlat[] {
  const sorted: IContactPatchRadiusFlat[] = [...points].sort(
    (a: IContactPatchRadiusFlat, b: IContactPatchRadiusFlat): number => a.u - b.u || a.v - b.v,
  );
  const unique: IContactPatchRadiusFlat[] = sorted.filter(
    (point: IContactPatchRadiusFlat, i: number): boolean =>
      i === 0 ||
      sorted[i - 1]!.u !== point.u ||
      sorted[i - 1]!.v !== point.v,
  );
  return unique.length < 2 ? unique : walkPatchHull(unique);
}
