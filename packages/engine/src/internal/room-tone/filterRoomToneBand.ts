import type { IRoomToneBand } from "./IRoomToneBand";

/** Run one sample through a band's two stages, advancing their state. */
export function filterRoomToneBand(band: IRoomToneBand, x: number): number {
  const s: number[] = band.state;
  let input: number = x;
  for (let at: number = 0; at < 8; at += 4) {
    const y: number =
      band.b0 * input -
      band.b0 * s[at + 1]! -
      band.a1 * s[at + 2]! -
      band.a2 * s[at + 3]!;
    s[at + 1] = s[at]!;
    s[at] = input;
    s[at + 3] = s[at + 2]!;
    s[at + 2] = y;
    input = y;
  }
  return input;
}
