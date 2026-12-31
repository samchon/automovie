/** Whether every vertex of the skin has an exact sagittal partner with mirrored face fan. */
export function isFullMirror(
  partners: Int32Array | undefined,
): partners is Int32Array {
  if (partners === undefined || partners.length === 0) return false;
  for (let i: number = 0; i < partners.length; ++i)
    if (partners[i]! < 0) return false;
  return true;
}
