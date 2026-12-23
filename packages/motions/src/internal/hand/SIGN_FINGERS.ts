import type { handDigits } from "./handDigits";

/** What the fingers show for rock, paper and scissors. */
export const SIGN_FINGERS = {
  rock: "fist",
  paper: "saluteFlat",
  scissors: "victory",
} as const satisfies Record<string, handDigits.Fingers>;
