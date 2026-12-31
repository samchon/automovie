import type {
  AutoMovieQuaternionTuple,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieMeshSkinCorrectives,
} from "@automovie/interface";

import type { IHumanSurfaceNet } from "../profile-loft/IHumanSurfaceNet";
import type { IHumanChannelMotion } from "./IHumanChannelMotion";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanHelper } from "./IHumanHelper";
import type { IHumanJawRig } from "./IHumanJawRig";
import type { IHumanSkinChainRig } from "./IHumanSkinChainRig";
import type { IPrepareHumanSkinOptions } from "./IPrepareHumanSkinOptions";

/** Everything that decides the binding of the face. */
export interface IHumanFaceSkinInput extends Pick<
  IPrepareHumanSkinOptions,
  "mouth" | "faceLandmarks" | "gains"
> {
  /** Greatest error of a point of the drawn skin that is allowed, metres. */
  readonly accuracy: number;

  /** The skin at rest, metres, with its owner charts. */
  readonly mesh: Pick<IAutoMovieConstructionRealization.IMesh, "positions" | "indices" | "coordinates" | "owners"> & {
    readonly net?: IHumanSurfaceNet;
  };

  /** Smooth rest normals, xyz per vertex. */
  readonly normals: number[];

  /** Joint names in skin slot order, before the lids' helpers join. */
  readonly palette: readonly string[];

  /** Palette slots per vertex, aligned with `weights`. */
  readonly boneIndices: readonly number[];

  /** Influences per vertex as the body gave them. */
  readonly weights: readonly number[];

  /** The skeleton of the body with its axes and rest frames. */
  readonly rig: IHumanDerivedSkinRig;

  /** The helpers of the body and those of the chains. */
  readonly helpers: readonly IHumanHelper[];

  /** What moves and stops the chains, the tongue among them. */
  readonly chains: readonly Pick<IHumanSkinChainRig, "expressionJoints" | "floor" | "motions">[];

  /** The correctives of the body's poses. */
  readonly correctives: IAutoMovieMeshSkinCorrectives | undefined;

  /** The globes in the rest frames of their bones. */
  readonly eyeMeshes: readonly IAutoMovieHumanPreparedSkinEye[];

  /** How the channels of the gaze turn the eyes. */
  readonly gaze: readonly IHumanChannelMotion[];

  /** The jaw's joint and channels. */
  readonly jaw: IHumanJawRig;

  /** The jaw bone's place in metres and its turn at rest. */
  readonly jawFrame: {
    readonly position: readonly number[];
    readonly rotation: AutoMovieQuaternionTuple;
  };
}
