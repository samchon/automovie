import type { IRoomToneBand } from "./IRoomToneBand";

/**
 * Run one sample through a band's two stages, advancing their history.
 *
 * The history holds `[x1, x2, y1, y2]` of the first stage, then of the second,
 * at `offset` in `state`; Godot's `AudioFilterSW::Processor::process_one`
 * keeps the same four values per section beside its prepared coefficients.
 */
export function filterRoomToneBand(
  band: IRoomToneBand,
  state: Float64Array,
  offset: number,
  x: number,
): number {
  const b0: number = band.b0;
  const a1: number = band.a1;
  const a2: number = band.a2;
  const y0: number =
    b0 * x -
    b0 * state[offset + 1]! -
    a1 * state[offset + 2]! -
    a2 * state[offset + 3]!;
  state[offset + 1] = state[offset]!;
  state[offset] = x;
  state[offset + 3] = state[offset + 2]!;
  state[offset + 2] = y0;

  const o2: number = offset + 4;
  const y1: number =
    b0 * y0 -
    b0 * state[o2 + 1]! -
    a1 * state[o2 + 2]! -
    a2 * state[o2 + 3]!;
  state[o2 + 1] = state[o2]!;
  state[o2] = y0;
  state[o2 + 3] = state[o2 + 2]!;
  state[o2 + 2] = y1;
  return y1;
}
