import type { IQuadrature } from "./IQuadrature";

/** The shared inputs of any roll at one clamped time. */
export interface IVehicleRollSample extends IQuadrature {
  readonly piece: number;
  readonly distance: number;
  readonly progress: number;
  readonly terminal: boolean;
}
