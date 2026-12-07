import type { ISoftBodySkinProjection } from "./ISoftBodySkinProjection";

/** Skin indices needing normals and an independent integration's projections. */
export interface ISoftBodyPreparedSkin {
  normalSlots: readonly number[];
  open(): ISoftBodySkinProjection;
}
