import type { IGroundFace } from "./IGroundFace";

/** Prepared convexity, hole boxes and lazy whole-ground triangulation for one ground solid. */
export interface IGroundCache {
  readonly convex: boolean;
  readonly boundary2d: readonly (readonly [number, number])[] | null;
  readonly holeBounds: readonly {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  }[];
  whole?: readonly IGroundFace[];
}
