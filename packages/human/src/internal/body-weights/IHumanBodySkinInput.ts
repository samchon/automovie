import type {
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieHelperBone,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanDerivedSkinRig } from "../skin-rig/IHumanDerivedSkinRig";

/** Everything that decides the binding of the body's skin. */
export interface IHumanBodySkinInput extends Pick<
  IHumanDerivedSkinRig,
  "jointAxes" | "restFrames"
> {
  /** Rest xyz triples in body metres. */
  readonly positions: ArrayLike<number>;

  /** Triangle corners, facing outward. */
  readonly indices: ArrayLike<number>;

  /** The first vertex at each seam position. */
  readonly coincident: Int32Array;

  /** Joint names in skin slot order, the bones before the helpers. */
  readonly palette: readonly AutoMovieSkinJoint[];

  /** Rest places of the bones, metres. */
  readonly jointPositions: ReadonlyMap<AutoMovieSkinJoint, AutoMovieVector3Tuple>;

  /** The bones with their parents and ranges. */
  readonly bones: IHumanDerivedSkinRig["skeleton"]["bones"];

  /** The resolved bones of the rest pose. */
  readonly restBones: readonly IAutoMovieResolvedBone[];

  /** The helpers in the palette, which share the twist of their segments. */
  readonly helpers: readonly IAutoMovieHelperBone[];

  /**
   * Bones whose skin moves by a law of its own, such as the jaw and the eyes, each with
   * the bone that carries it here.
   */
  readonly given: ReadonlyMap<string, string>;

  /** Where a bone ends on the body, metres. */
  readonly ends: ReadonlyMap<string, IAutoMovieVector3>;

  /** The slot that a vertex follows alone, by the first vertex of its seam position. */
  readonly held: ReadonlyMap<number, number>;

  /** Per vertex, the number of the rigid plate to which it belongs, or -1. */
  readonly plates: Int32Array;
}
