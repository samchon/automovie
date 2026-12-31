import type { SeatbeltTongueDimension } from "./SeatbeltTongueDimension";

export const SEATBELT_TONGUE_REFERENCE: Readonly<Record<SeatbeltTongueDimension, number>> = {
  width: 0.06,
  thickness: 0.0025,
  slotWidth: 0.048,
  slotHeight: 0.006,
  slotRib: 0.004,
  bladeWidth: 0.022,
  bladeLength: 0.02,
  windowWidth: 0.012,
  windowHeight: 0.008,
  windowRib: 0.005,
  gripHeight: 0.022,
  gripThickness: 0.012,
  mass: 0.05,
};
