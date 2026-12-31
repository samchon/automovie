import type { CableCarDimension } from "./CableCarDimension";

export const CABLE_CAR_REFERENCE: Readonly<Record<CableCarDimension, number>> = {
  hangerLength: 2.2, hangerDiameter: 0.12, cabinLength: 2.4, cabinWidth: 2, cabinHeight: 2.2,
  wall: 0.05, sill: 0.85, doorWidth: 0.8, seatHeight: 0.45, seatDepth: 0.42, mass: 650,
};
