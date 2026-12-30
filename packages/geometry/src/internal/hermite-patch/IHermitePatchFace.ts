import type { IHermitePatchSide } from "./IHermitePatchSide";

/** One four-sided bicubic Hermite-Coons patch with owner and chart ranges. */
export interface IHermitePatchFace {
  readonly owner: number;
  readonly south: IHermitePatchSide;
  readonly north: IHermitePatchSide;
  readonly west: IHermitePatchSide;
  readonly east: IHermitePatchSide;
  readonly stationRange: readonly [number, number];
  readonly phaseRange: readonly [number, number];
  readonly flipWinding?: boolean;
}
