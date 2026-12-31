import type { BoatKind } from "./BoatKind";
import type { IBoatForm } from "./IBoatForm";

export const BOAT_FORMS: Readonly<Record<BoatKind, Readonly<IBoatForm>>> = {
  rowboat: { stern: "transom", rowing: "sculls" },
  canoe: { stern: "sharp", rowing: "paddles" },
  launch: { stern: "transom", rowing: "sweeps" },
};
