import type {
  AutoMovieQuaternionTuple,
  AutoMovieSkinJoint,
  IAutoMovieConstructionRealization,
  IAutoMovieHelperBone,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IPrepareHumanSkinOptions } from "./IPrepareHumanSkinOptions";

/** Everything that decides the binding of the face. */
export interface IHumanFaceSkinInput extends Pick<
  IPrepareHumanSkinOptions,
  "mouth" | "faceLandmarks" | "lidMargins"
> {
  /** The skin at rest, metres, with its owner charts. */
  readonly mesh: Pick<IAutoMovieConstructionRealization.IMesh, "positions" | "indices" | "coordinates" | "owners">;

  /** Smooth rest normals, xyz per vertex. */
  readonly normals: number[];

  /** The first vertex at each place of a seam, on a grid of 10 micrometres. */
  readonly micro: Int32Array;

  /** The first vertex at each place, on a grid of a nanometre. */
  readonly nano: Int32Array;

  /** Joint names in skin slot order, before the lids' helpers join. */
  readonly palette: readonly AutoMovieSkinJoint[];

  /** Palette slots per vertex, aligned with `weights`. */
  readonly boneIndices: readonly number[];

  /** Influences per vertex as the body gave them. */
  readonly weights: readonly number[];

  /** How the skin blends its joints. */
  readonly method: "linear" | "dual-quaternion";

  /** The skeleton of the body with its axes and rest frames. */
  readonly rig: IHumanDerivedSkinRig;

  /** The helpers of the skeleton, the tongue and the body. */
  readonly helpers: readonly IAutoMovieHelperBone[];

  /** The resolved bones of the rest skeleton. */
  readonly restBones: readonly IAutoMovieResolvedBone[];

  /** The correctives of the body's poses. */
  readonly correctives: IAutoMovieMeshSkinCorrectives | undefined;

  /** The globes in the rest frames of their bones. */
  readonly eyeMeshes: readonly IAutoMovieHumanPreparedSkinEye[];

  /** The jaw's joint and channels. */
  readonly jaw: IHumanJawRig;

  /** The jaw bone's place in metres and its turn at rest. */
  readonly jawFrame: {
    readonly position: readonly number[];
    readonly rotation: AutoMovieQuaternionTuple;
  };
}
