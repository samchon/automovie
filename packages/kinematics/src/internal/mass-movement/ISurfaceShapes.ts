import type { cutConvex } from "./cutConvex";
import type { groundCacheOf } from "./groundCacheOf";

/** Local geometry only. The pose and the region occupied on the ground vary per reading. */
export interface ISurfaceShapes {
  readonly parts: typeof cutConvex;
  readonly terrain: typeof groundCacheOf;
}
