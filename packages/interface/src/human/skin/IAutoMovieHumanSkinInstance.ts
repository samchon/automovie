import type { IAutoMovieGeometryError } from "../../errors/IAutoMovieGeometryError";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieResolvedBone } from "../../pose/IAutoMovieResolvedBone";
import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";
import type { IAutoMovieRigPose } from "../../rig/IAutoMovieRigPose";
import type { IAutoMovieHumanPreparedSkin } from "./IAutoMovieHumanPreparedSkin";
import type { IAutoMovieHumanSkinInstancePatch } from "./IAutoMovieHumanSkinInstancePatch";
import type { IAutoMovieHumanSkinInstanceSnapshot } from "./IAutoMovieHumanSkinInstanceSnapshot";
import type { IAutoMovieHumanSkinInstanceStats } from "./IAutoMovieHumanSkinInstanceStats";
import type { IAutoMovieHumanSkinInstanceUpdateResult } from "./IAutoMovieHumanSkinInstanceUpdateResult";
import type { IAutoMovieHumanSkinPoint } from "./IAutoMovieHumanSkinPoint";

/**
 * Independent mutable runtime instance backed by one immutable
 * {@link IAutoMovieHumanPreparedSkin}.
 *
 * Multiple instances share rest geometry, bind weights and morph targets while
 * maintaining independent poses, which hold the root and the channels of the face too, and posed
 * vertex buffers without regenerating anatomy or rebinding.
 */
export interface IAutoMovieHumanSkinInstance {
  /** Immutable prepared shape shared by every instance derived from it. */
  readonly prepared: IAutoMovieHumanPreparedSkin;

  /** Current monotonic pose revision (starts at zero for neutral). */
  readonly poseRevision: number;

  /** Whether this instance has been disposed. */
  readonly disposed: boolean;

  /** Live runtime counters confirming zero warm generation or rebind calls. */
  readonly stats: IAutoMovieHumanSkinInstanceStats;

  /** Capture an immutable snapshot of this instance's current mutable state. */
  snapshot(): IAutoMovieHumanSkinInstanceSnapshot;

  /**
   * Replace the active pose atomically.
   *
   * Every pose is drawn. A value past what the rig admits stops there, and one for something that
   * this skin does not have is left out. Of two values for one coordinate the last counts. What the
   * pose leaves out rests, or follows as the rig states. A channel that this face lacks plays on
   * its neighbours. A root without a rotation stands upright. A warning names each value that is
   * not drawn as asked. Only a disposed instance refuses.
   */
  applyPose(pose: IAutoMovieRigPose): IAutoMovieHumanSkinInstanceUpdateResult;

  /**
   * Apply a partial update atomically. The updated pose is drawn as {@link applyPose} draws one.
   */
  patch(
    patch: IAutoMovieHumanSkinInstancePatch,
  ): IAutoMovieHumanSkinInstanceUpdateResult;

  /**
   * Restore a previously captured snapshot atomically.
   */
  restore(
    snapshot: IAutoMovieHumanSkinInstanceSnapshot,
  ): IAutoMovieHumanSkinInstanceUpdateResult;

  /**
   * Read the posed body vertex positions `[x, y, z, ...]` in metres, cached
   * per `poseRevision` in a reused buffer.
   */
  positions(): Float64Array;

  /**
   * Read the posed positions `[x, y, z, ...]` of one of the prepared skin's
   * eye globes or mouth parts, by its piece name, in the body's frame in
   * metres: a globe carried rigidly by its eye bone, a mouth part skinned to
   * its bone with its jaw slide targets. Cached per `poseRevision` in a reused
   * buffer; throws for a name the prepared skin has no part of.
   */
  partPositions(name: string): Float64Array;

  /**
   * What the skin does not meet of its strain under the active pose, for the body
   * and each part whose positions were read at this `poseRevision`. Each is a
   * warning. Empty where all is met, and where nothing was read yet, because
   * reading this places nothing.
   */
  missed(): readonly IAutoMovieGeometryError[];

  /**
   * Read the world transforms of every link of the rig for the active pose, in the order of
   * {@link IAutoMovieHumanPreparedSkin.restBones}.
   */
  resolvedBones(): readonly IAutoMovieResolvedBone[];

  /**
   * Read what a coordinate of the rig comes to in the active pose, also one that follows others.
   * `null` when the rig has no such coordinate.
   */
  valueOf(coordinate: IAutoMovieRigCoordinate): number | null;

  /** Read the weight of each morph target of the body for the active pose. */
  morphWeights(): readonly number[];

  /**
   * Place a located point of the skin (`IAutoMovieHumanPreparedSkin.locate`)
   * under the active pose and expressions: its weights of its triangle's
   * posed corners, on the drawn surface, in the body's frame in metres.
   */
  skinPoint(point: IAutoMovieHumanSkinPoint): IAutoMovieVector3;

  /** Release mutable instance buffers; idempotent. */
  dispose(): void;
}
