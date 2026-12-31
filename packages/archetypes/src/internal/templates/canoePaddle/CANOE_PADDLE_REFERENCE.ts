import type { CanoePaddleDimension } from "./CanoePaddleDimension";

export const CANOE_PADDLE_REFERENCE: Readonly<Partial<Record<CanoePaddleDimension, number>>> = {
  gripSetback: 0.24,
  shaftDiameter: 0.031,
  gripLength: 0.14,
  topGripLength: 0.11,
  topGripDiameter: 0.034,
  bladeThickness: 0.009,
  bladeRidge: 0.003,
};
