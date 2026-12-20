import type { IFloorDirection } from "./IFloorDirection";

/** A signed distance read with an optional caller-owned normal. */
export type SignedDistance = (
  px: number,
  pz: number,
  normal?: IFloorDirection,
) => number;
