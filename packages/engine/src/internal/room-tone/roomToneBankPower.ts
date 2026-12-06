import type { IRoomToneBand } from "./IRoomToneBand";
import { ROOM_TONE_GRID_POINTS } from "./ROOM_TONE_GRID_POINTS";
import { roomToneBankResponse } from "./roomToneBankResponse";

/**
 * The bank's power gain for white input: the mean over ω in (0, π) of |Σ g_k
 * H_k(e^jω)|², on a midpoint grid of 8192 frequencies, which equals the output
 * variance over the input variance.
 */
export function roomToneBankPower(bank: readonly IRoomToneBand[]): number {
  const points: number = ROOM_TONE_GRID_POINTS;
  let sum: number = 0;
  for (let index: number = 0; index < points; ++index) {
    const [re, im]: [number, number] = roomToneBankResponse(
      bank,
      (Math.PI * (index + 0.5)) / points,
    );
    sum += re * re + im * im;
  }
  return sum / points;
}
