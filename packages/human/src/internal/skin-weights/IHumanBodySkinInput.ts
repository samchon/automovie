import type {
  AutoMovieVector3Tuple,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanDerivedSkinRig } from "../skin-rig/IHumanDerivedSkinRig";
import type { IHumanHelper } from "../skin-rig/IHumanHelper";
import type { IHumanSkinPivot } from "./IHumanSkinPivot";
import type { IHumanSkinRings } from "./IHumanSkinRings";

/** Everything that decides the binding of the body's skin. */
export interface IHumanBodySkinInput extends Pick<
  IHumanDerivedSkinRig,
  "jointAxes" | "restFrames"
> {
  /** Rest xyz triples in body metres. */
  readonly positions: ArrayLike<number>;

  /** Triangle corners, facing outward. */
  readonly indices: ArrayLike<number>;

  /** Joint names in skin slot order, the bones before the helpers. */
  readonly palette: readonly string[];

  /** Rest places of the bones, metres. */
  readonly jointPositions: ReadonlyMap<string, AutoMovieVector3Tuple>;

  /** The bones with their parents and ranges. */
  readonly bones: IHumanDerivedSkinRig["skeleton"]["bones"];

  /** The resolved bones of the rest pose. */
  readonly restBones: readonly IAutoMovieResolvedBone[];

  /** The helpers in the palette, which share the twist of their segments. */
  readonly helpers: readonly IHumanHelper[];

  /**
   * Bones whose skin moves by a law of its own, such as the jaw and the eyes, each with
   * the bone that carries it here.
   */
  readonly given: ReadonlyMap<string, string>;

  /** The points through which a bone runs from its joint to its end on the body, metres. */
  readonly ends: ReadonlyMap<string, readonly IAutoMovieVector3[]>;

  /** Additional straight pieces of a bone's own skeleton, such as ribs, metres. */
  readonly branches?: ReadonlyMap<
    string,
    readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[]
  >;

  /** The joints that one bone of the palette moves together, each with skin of its own. */
  readonly pivots: readonly IHumanSkinPivot[];

  /** The slot that a vertex follows alone, by vertex. */
  readonly held: ReadonlyMap<number, number>;

  /** Rings of skin at which the turns of the limbs end. */
  readonly rings?: IHumanSkinRings;

  /** Per vertex, the number of the rigid plate to which it belongs, or -1. */
  readonly plates: Int32Array;

  /**
   * Surface part names indexed by owner id in `coordinates`.
   * When present alongside `coordinates` on a human skeleton, binding derives
   * weights directly from authored anatomical-region correspondence.
   */
  readonly owners?: readonly string[];

  /** Per-vertex `[owner, station, phase]` triples aligned with `positions`. */
  readonly coordinates?: ArrayLike<number>;

  /** Optional sagittal vertex partner indices aligned with `positions`. */
  readonly partners?: Int32Array;

  /**
   * Optional explicit limb/trunk hold heights (e.g. from `humanSkinHolds`),
   * allowing authored weighting to enforce chest/hip/arm holds directly without
   * plane-slicing the mesh in `holdHumanSkinRings`.
   */
  readonly holds?: readonly import("./IHumanSkinHold").IHumanSkinHold[];
}
