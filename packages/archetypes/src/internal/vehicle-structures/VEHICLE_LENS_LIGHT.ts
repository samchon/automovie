import type { IVehicleLenses } from "./IVehicleLenses";

/** The lenses of a road vehicle whose author states none. Every figure is an estimate. */
export const VEHICLE_LENS_LIGHT: Readonly<IVehicleLenses> = {
  head: { r: 0.8, g: 0.8, b: 0.8 },
  tail: {
    unlit: { r: 0.35, g: 0.01, b: 0.01 },
    lit: { r: 1, g: 0.02, b: 0.01 },
  },
  indicator: {
    unlit: { r: 0.6, g: 0.2, b: 0.02 },
    lit: { r: 1, g: 0.35, b: 0.02 },
  },
  share: { tail: 0.2, brake: 0.8 },
  roughness: 0.15,
};
