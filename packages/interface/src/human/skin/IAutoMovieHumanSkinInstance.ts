import type { IAutoMovieGeometryError } from "../../errors/IAutoMovieGeometryError";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMoviePose } from "../../pose/IAutoMoviePose";
import type { IAutoMovieResolvedBone } from "../../pose/IAutoMovieResolvedBone";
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
 * maintaining independent poses, root placements, expression weights and posed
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
   * Every pose is drawn. A joint or helper past its limit turns as asked, but a
   * helper that follows a moving joint stops at its limit. One that this skin
   * does not have is left out, and of a repeated one the last counts. A root
   * without a rotation stands upright, and a helper asked for no size keeps its
   * own. Of a pose for another skeleton the joints that both have are drawn. A
   * warning names each joint and how far it is past its limit. Only a disposed
   * instance refuses.
   */
  applyPose(pose: IAutoMoviePose): IAutoMovieHumanSkinInstanceUpdateResult;

  /**
   * Apply a partial update atomically. The updated pose is drawn as
   * {@link applyPose} draws one, and a weight that the skin cannot follow is
   * not drawn. Each is named by a warning.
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
   * Read the resolved world transforms of all skeleton bones for the active
   * pose.
   */
  resolvedBones(): readonly IAutoMovieResolvedBone[];

  /**
   * Read the combined driven and expression morph weights for the active pose.
   */
  morphWeights(): readonly (number | undefined)[];

  /**
   * Place a located point of the skin (`IAutoMovieHumanPreparedSkin.locate`)
   * under the active pose and expressions: its weights of its triangle's
   * posed corners, on the drawn surface, in the body's frame in metres.
   */
  skinPoint(point: IAutoMovieHumanSkinPoint): IAutoMovieVector3;

  /** Release mutable instance buffers; idempotent. */
  dispose(): void;
}
