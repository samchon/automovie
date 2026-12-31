import type { BoatAffordance } from "./BoatAffordance";

export const BOAT_AFFORDANCES: readonly BoatAffordance[] = [
  "thwart0",
  "thwart1",
  "thwart2",
  "thwart3",
  "thwart4",
  "thwart5",
  "thwart6",
  "thwart7",
  "sternSeat",
  "inside",
  "gunwale",
  "bow",
  "stern",
  ...(["", 0, 1, 2, 3, 4, 5, 6, 7] as const).flatMap((bench) =>
    (["Oarlock", "Oar", "Feather", "Grip", "Tip"] as const).flatMap((part) =>
      (["left", "right"] as const).map((side) => `${side}${part}${bench}` as const),
    ),
  ),
];
