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
  let input: number = x;
  for (let at: number = offset; at < offset + 8; at += 4) {
    const y: number =
      band.b0 * input -
      band.b0 * state[at + 1]! -
      band.a1 * state[at + 2]! -
      band.a2 * state[at + 3]!;
    state[at + 1] = state[at]!;
    state[at] = input;
    state[at + 3] = state[at + 2]!;
    state[at + 2] = y;
    input = y;
  }
  return input;
}
