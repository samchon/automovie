/**
 * Put a plane among the nearest ones that are kept in their order. Where two are as near,
 * the one that came first goes first.
 *
 * @param most How many are kept. A list of three is searched faster from its end than all are sorted.
 */
export function keepNearestLoftPlanes<Plane extends { readonly far: number }>(
  kept: Plane[], plane: Plane, most: number,
): void {
  let k: number = kept.length;
  while (k > 0 && kept[k - 1]!.far > plane.far) --k;
  if (k === most) return;
  kept.splice(k, 0, plane);
  if (kept.length > most) kept.pop();
}
