import type { KayakPaddleDimension } from "./KayakPaddleDimension";

export const KAYAK_PADDLE_REFERENCE: Readonly<Partial<Record<KayakPaddleDimension, number>>> = {
  gripSpacing: 0.54,
  shaftDiameter: 0.029,
  gripLength: 0.15,
  bladeThickness: 0.009,
  bladeRidge: 0.011,
  ferruleLength: 0.09,
  featherTurn: 90,
};
