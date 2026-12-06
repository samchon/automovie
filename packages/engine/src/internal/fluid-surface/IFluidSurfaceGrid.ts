import type { IFluidSurfaceAxisCell } from "./IFluidSurfaceAxisCell";

/** Fixed inputs shared by all surface reads of an admitted fluid domain. */
export interface IFluidSurfaceGrid {
  readonly domain: string;
  readonly originY: number;
  readonly bed: readonly number[];
  readonly dry: number;
  readonly columns: readonly IFluidSurfaceAxisCell[];
  readonly rows: readonly IFluidSurfaceAxisCell[];
  readonly quads: readonly number[];
}
