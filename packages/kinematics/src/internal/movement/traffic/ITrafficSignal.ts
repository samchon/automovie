import type { IStreetSignal } from "./IStreetSignal";

export interface ITrafficSignal {
  readonly lane: number;
  readonly source: IStreetSignal;
}
