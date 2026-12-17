import { nclose } from "#config/assertions/nclose";

/** Compare all three vector components with the same absolute tolerance. */
export function vclose(
  v: { readonly x: number; readonly y: number; readonly z: number },
  e: { readonly x: number; readonly y: number; readonly z: number },
  eps: number = 1e-6,
): boolean {
  return (
    nclose(v.x, e.x, eps) && nclose(v.y, e.y, eps) && nclose(v.z, e.z, eps)
  );
}
