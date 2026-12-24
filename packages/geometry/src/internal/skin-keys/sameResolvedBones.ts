import type { IAutoMovieResolvedBone } from "@automovie/interface";

/** Whether two lists hold the same bones with the same transforms to the bit. */
export function sameResolvedBones(
  a: readonly IAutoMovieResolvedBone[],
  b: readonly IAutoMovieResolvedBone[],
): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) {
    const r: IAutoMovieResolvedBone = a[i]!;
    const p: IAutoMovieResolvedBone = b[i]!;
    if (
      r.bone !== p.bone ||
      r.worldPosition.x !== p.worldPosition.x ||
      r.worldPosition.y !== p.worldPosition.y ||
      r.worldPosition.z !== p.worldPosition.z ||
      r.worldRotation.x !== p.worldRotation.x ||
      r.worldRotation.y !== p.worldRotation.y ||
      r.worldRotation.z !== p.worldRotation.z ||
      r.worldRotation.w !== p.worldRotation.w ||
      r.localRotation.x !== p.localRotation.x ||
      r.localRotation.y !== p.localRotation.y ||
      r.localRotation.z !== p.localRotation.z ||
      r.localRotation.w !== p.localRotation.w
    )
      return false;
  }
  return true;
}
