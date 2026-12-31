import { BOAT_FORMS } from "./BOAT_FORMS";
import type { BoatDimension } from "./BoatDimension";
import type { BoatKind } from "./BoatKind";
import { referBoat } from "./referBoat";

export const BOAT_REFERENCE: Readonly<Record<BoatKind, Readonly<Partial<Record<BoatDimension, number>>>>> = {
  rowboat: referBoat(BOAT_FORMS.rowboat),
  canoe: referBoat(BOAT_FORMS.canoe),
  launch: referBoat(BOAT_FORMS.launch),
};
