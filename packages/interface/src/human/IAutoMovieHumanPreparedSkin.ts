import type { IAutoMovieMesh } from "../model/IAutoMovieMesh";
import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMovieResolvedBone } from "../pose/IAutoMovieResolvedBone";
import type { IAutoMovieRestFrame } from "../pose/IAutoMovieRestFrame";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieJointAxes } from "../skeleton/IAutoMovieJointAxes";
import type { IAutoMovieSkeleton } from "../skeleton/IAutoMovieSkeleton";
import type { IAutoMovieHumanMaterialCoordinate } from "./IAutoMovieHumanMaterialCoordinate";
import type { IAutoMovieHumanPreparedSkinEye } from "./IAutoMovieHumanPreparedSkinEye";
import type { IAutoMovieHumanSkinDiscardSummary } from "./IAutoMovieHumanSkinDiscardSummary";
import type { IAutoMovieHumanSkinInstance } from "./IAutoMovieHumanSkinInstance";
import type { IAutoMovieHumanSkinWeightBinding } from "./IAutoMovieHumanSkinWeightBinding";

/**
 * Immutable prepared realistic Human shape ready for zero-regeneration posing
 * across any number of independent runtime instances.
 *
 * Follows the glTF / MPFB2 / Anny standard: the rest skin is realized once per
 * shape, joints and inverse binds are derived from its anatomical frames,
 * shape-invariant weights are sampled from normalized material coordinates
 * with at most four normalized influences per vertex, and twist helpers plus
 * joint-driven morph targets handle deformation.
 */
export interface IAutoMovieHumanPreparedSkin {
  /** Shape input revision identifier keying this prepared immutable shape. */
  readonly revision: string;

  /** Canonical 55-bone humanoid skeleton derived from this shape's rest frames. */
  readonly skeleton: IAutoMovieSkeleton;

  /** Per-bone clinical joint axes (ISB conventions where defined). */
  readonly jointAxes: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
  >;

  /** Per-bone clinical rest frames mapping clinical angles into rig space. */
  readonly restFrames: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
  >;

  /** Resolved rest-pose bone transforms (parent before child, metres). */
  readonly restBones: readonly IAutoMovieResolvedBone[];

  /**
   * Complete consumer-ready model carrying the skinned body mesh, rigidly
   * attached eye globes, skeleton and default skin material.
   */
  readonly model: IAutoMovieModel;

  /** Skinned neutral body mesh with weights, roll helpers and corrective targets. */
  readonly bodyMesh: IAutoMovieMesh;

  /** Independent eye globe meshes attached to `leftEye` and `rightEye`. */
  readonly eyeMeshes: readonly IAutoMovieHumanPreparedSkinEye[];

  /** Normalized material coordinates aligned one-to-one with `bodyMesh` vertices. */
  readonly coordinates: readonly IAutoMovieHumanMaterialCoordinate[];

  /** Per-owner four-influence weight truncation summary recorded at bind time. */
  readonly discardedWeightStats: Readonly<
    Record<string, IAutoMovieHumanSkinDiscardSummary>
  >;

  /**
   * Evaluate the shape-invariant skin weight binding at any normalized
   * material coordinate (for overlays, attachments or retessellation).
   */
  evaluateWeight(
    coord: IAutoMovieHumanMaterialCoordinate,
  ): IAutoMovieHumanSkinWeightBinding;

  /** Create a new independent mutable pose instance sharing this prepared shape. */
  instantiate(): IAutoMovieHumanSkinInstance;
}
