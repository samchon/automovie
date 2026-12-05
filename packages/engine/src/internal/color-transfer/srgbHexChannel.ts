import { linearChannelToSrgb } from "./linearChannelToSrgb";

/**
 * One linear component as its two lowercase hexadecimal display digits.
 */
export function srgbHexChannel(component: number): string {
  return Math.round(
    linearChannelToSrgb(Math.min(1, Math.max(0, component))) * 255,
  )
    .toString(16)
    .padStart(2, "0");
}
