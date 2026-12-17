import type { IGltfTrack } from "./IGltfTrack";

/**
 * Retain only direct values whose neighbors are not available yet. Adaptive
 * channels already share a cache. Never copy a full pose into this table.
 */
export function recordGltfObservation(
  track: IGltfTrack,
  time: number,
  value: number[],
): void {
  const offset: number = track.observed ?? 0;
  const end: number = offset + track.width + 1;
  let buffer: Float64Array | undefined = track.observations;
  if (!buffer || end > buffer.length) {
    const next: Float64Array = new Float64Array(
      buffer ? buffer.length * 2 : end,
    );
    if (buffer) next.set(buffer);
    buffer = next;
    track.observations = next;
  }
  buffer[offset] = time;
  buffer.set(value, offset + 1);
  track.observed = end;
}
