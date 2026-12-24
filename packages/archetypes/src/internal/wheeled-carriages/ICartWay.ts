/** Whether a carrier is towed by what goes ahead of it, and what it sounds of. */
export interface ICartWay {
  towed: boolean;
  acoustic: "metal" | "wood";
}
