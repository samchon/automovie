import { readSweepFrameChange } from "./readSweepFrameChange";

/** Project one pose's frame changes onto the integration planes. */
export function writeSweepVolumeChanges(
  frames: Float64Array,
  out: Float64Array,
): void {
  for (let i: number = 0; i < out.length / 3; ++i) {
    const a: number = 24 * i;
    const m: number = a + 12;
    const b: number = a + 24;
    out[3 * i] = readSweepFrameChange(frames, a, b, m, 0);
    out[3 * i + 1] = readSweepFrameChange(frames, a, b, m, 3);
    out[3 * i + 2] = readSweepFrameChange(frames, a, b, m, 6);
  }
}
