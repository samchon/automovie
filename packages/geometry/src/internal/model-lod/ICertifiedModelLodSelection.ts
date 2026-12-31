import type { IAutoMovieModel } from "@automovie/interface";

/** Deterministic view-certified LOD selection result with full-original fallback. */
export interface ICertifiedModelLodSelection {
  readonly tierIndex: number | null;
  readonly model: IAutoMovieModel;
  readonly reason:
    | "tier"
    | "unprofitable"
    | "no_tiers"
    | "fallback_full";
  readonly pixelError: number;
  readonly triangles: number;
}
