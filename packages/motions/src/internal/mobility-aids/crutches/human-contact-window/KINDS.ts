import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

/**
 * The ways a part bears, as data. `bear` is a part that carries weight
 * without being a foot's plant: a knee or a shin on the floor, a palm on a
 * vault, a forearm on a table.
 */
export const KINDS: readonly IAutoMovieMotionHumanContactWindow["kind"][] = [
  "plant",
  "pivot",
  "grip",
  "seat",
  "lie",
  "strike",
  "bear",
];
