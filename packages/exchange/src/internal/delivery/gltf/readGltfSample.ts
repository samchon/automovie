import type { IGltfTrack } from "./IGltfTrack";

/** Detach a borrowed local sample and normalize its orientation before another seek. */
export function readGltfSample(
  track: IGltfTrack,
  values: ArrayLike<number> | undefined,
): number[] | null {
  if (!values || values.length !== (track.optics?.inner ? 1 : track.width))
    return null;
  const result: number[] = Array.from(values);
  for (const value of result) {
    const encoded: number = Math.fround(value);
    if (
      !Number.isFinite(encoded) ||
      (track.channel.path === "scale" &&
      encoded <= 0)
    )
      return null;
  }
  if (track.optics && !track.optics.prepare(result)) return null;
  if (track.channel.path === "rotation") {
    const norm: number = Math.hypot(...result);
    if (!(norm > 0 && Number.isFinite(norm))) return null;
    for (let i: number = 0; i < 4; ++i) result[i] = result[i]! / norm;
  }
  return result;
}
