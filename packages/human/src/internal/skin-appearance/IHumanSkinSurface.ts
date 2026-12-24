import type { IHumanFaceLandmarks } from "../skin-relief/IHumanFaceLandmarks";
import type { IHumanSkinAppearanceSkin } from "./IHumanSkinAppearanceSkin";
import type { IHumanSkinRegions } from "./IHumanSkinRegions";

/** One rest skin as the regions of its colour read it. */
export interface IHumanSkinSurface {
  /** The prepared skin. */
  readonly skin: IHumanSkinAppearanceSkin;

  /** Flat rest positions, metres. */
  readonly positions: ArrayLike<number>;

  /** Flat unit normals, or null. */
  readonly normals: ArrayLike<number> | null;

  /** Three vertices per triangle. */
  readonly indices: ArrayLike<number>;

  /** Its lining, lips, palms and nails. */
  readonly parts: IHumanSkinRegions;

  /** Its facial landmarks, or null where they are not found. */
  readonly face: IHumanFaceLandmarks | null;

  /** Pattern of the person, an unsigned 32-bit integer. */
  readonly seed: number;
}
