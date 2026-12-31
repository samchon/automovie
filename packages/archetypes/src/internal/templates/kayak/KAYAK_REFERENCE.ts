import type { KayakDimension } from "./KayakDimension";

export const KAYAK_REFERENCE: Readonly<Partial<Record<KayakDimension, number>>> = {
  draft: 0.14, wall: 0.012, coaming: 0.024, seatDepth: 0.32, seatHeight: 0.094,
  seatAstern: 0.29, backHeight: 0.147, footAhead: 0.53, footHeight: 0.125, footTravel: 0.2,
  plateWidth: 0.105, plateHeight: 0.21, plateTilt: 70,
};
