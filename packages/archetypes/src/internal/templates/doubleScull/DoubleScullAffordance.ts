import type { DoubleScullSide } from "./DoubleScullSide";
import type { DoubleScullStation } from "./DoubleScullStation";

export type DoubleScullAffordance =
  | `${DoubleScullStation}${"Seat" | "Slide"}`
  | `${DoubleScullStation}${DoubleScullSide}${"Foot" | "Grip" | "Sweep" | "Dip" | "Feather" | "Tip"}`;
