import { isWithinTolerance } from "#config/internal/comparison/isWithinTolerance";

/** Whether each component differs by no more than the tolerance. */
export function areComponentsWithinTolerance(
  v: { readonly x: number; readonly y: number; readonly z: number },
  e: { readonly x: number; readonly y: number; readonly z: number },
  eps: number,
): boolean {
  return (
    isWithinTolerance(v.x, e.x, eps) && isWithinTolerance(v.y, e.y, eps) && isWithinTolerance(v.z, e.z, eps)
  );
}
