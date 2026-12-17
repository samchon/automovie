import type {
  IAutoMovieHumanSegmentFrame,
  IAutoMovieMeshMorphTarget,
} from "@automovie/interface";

import type { IHumanJawRig } from "../skin-rig/IHumanJawRig";
import type { IHumanModeAMaster } from "./IHumanModeAMaster";
import type { IHumanModeAOwnerSpec } from "./IHumanModeAOwnerSpec";
import type { IHumanModeBBasis } from "./IHumanModeBBasis";
import type { IHumanNativeModeAConfig } from "./IHumanNativeModeAConfig";
import type { IHumanParametricShapePrepareDiagnostics } from "./IHumanParametricShapePrepareDiagnostics";

/**
 * Preparation input for a unified real-time parametric shape session on one
 * fixed master topology (#5154).
 */
export interface IHumanParametricShapeInput {
  /**
   * Neutral fixed master mesh: rest positions in metres, area-weighted unit
   * normals, triangle indices, per-vertex `[owner, station, phase]`
   * coordinates, owner names and optional world-space morph targets.
   */
  readonly master: IHumanModeAMaster & {
    /** Neutral area-weighted unit normals, packed xyz. */
    readonly normals: ArrayLike<number>;

    /** Fixed triangle indices, three per triangle. */
    readonly indices: ArrayLike<number>;

    /** Optional neutral morph targets transported in tangent space on edits. */
    readonly targets?: readonly IAutoMovieMeshMorphTarget[];
  };

  /** Optional Mode-A analytic wall owner specs by surface owner name. */
  readonly modeAOwners?: ReadonlyMap<string, IHumanModeAOwnerSpec>;

  /**
   * Optional closed-form native fields adapter configuration. When provided,
   * `evaluate({ nativeFields })` drives both Mode-A wall scaling and
   * eye-chamber-coupled skeleton rest-frame sync directly from native fields.
   */
  readonly native?: IHumanNativeModeAConfig;

  /** Optional Mode-B linear shape basis bank on the same master topology. */
  readonly modeBBasis?: IHumanModeBBasis;

  /**
   * Optional neutral skeleton inputs for synchronizing humanoid bone rest
   * transforms and clinical rest frames on live edits.
   */
  readonly skeleton?: {
    /** Neutral segment rest frames in millimetres. */
    readonly baseFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;

    /** Independent neutral left frames, in the prepared skin's world millimetres. */
    readonly baseLeftFrames?: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;

    /** Neutral jaw rig (pivot and incisor in metres). */
    readonly jaw: IHumanJawRig;

    /** Optional skeleton identifier (default `"human-realistic"`). */
    readonly skeletonId?: string;
  };

  /**
   * Optional deterministic diagnostic sink invoked once at the end of
   * `prepareHumanParametricShape` with structural and precomputation work
   * counters (#5154). Omitted callbacks incur zero overhead.
   */
  readonly onPrepareDiagnostics?: (
    diagnostics: IHumanParametricShapePrepareDiagnostics,
  ) => void;
}
