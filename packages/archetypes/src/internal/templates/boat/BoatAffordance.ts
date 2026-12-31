import type { BoatOarPart } from "./BoatOarPart";

export type BoatAffordance =
  | `thwart${number}`
  | "sternSeat"
  | "inside"
  | "gunwale"
  | "bow"
  | "stern"
  | `${"left" | "right"}${BoatOarPart}`
  | `${"left" | "right"}${BoatOarPart}${number}`;
