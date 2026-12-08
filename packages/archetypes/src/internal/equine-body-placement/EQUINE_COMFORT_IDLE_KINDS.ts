import type { EquineComfortIdleKind } from "./EquineComfortIdleKind";

/** The idle comfort kinds in a fixed order, so a seed picks the same one every time. */
export const EQUINE_COMFORT_IDLE_KINDS: readonly EquineComfortIdleKind[] = [
  "rest",
  "doze",
  "swish",
  "twitch",
  "paw",
  "stamp",
  "shake",
  "cowKick",
  "yawn",
  "flehmen",
];
