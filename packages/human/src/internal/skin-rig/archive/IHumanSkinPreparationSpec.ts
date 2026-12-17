import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanPreparedSkinJaw,
} from "@automovie/interface";

import type { IHumanBodyConstructionParams } from "../../native-body/construction-params/IHumanBodyConstructionParams";
import type { IHumanMasterLodGrid } from "../../native-body/master-lod/IHumanMasterLodGrid";
import type { IHumanSkinPreparationMouthLod } from "./IHumanSkinPreparationMouthLod";

/**
 * The complete pre-realization input of one realistic skin preparation: the
 * specimen's construction parameter preset content, the construction and
 * piece tessellation chords, optional per-face chord or display-grid overrides,
 * the assembly source digest, and the static preparation flags.
 * Everything preparation also reads — the realized mesh, the segment frames,
 * the mouth anatomy, the face landmarks and the eye and mouth pieces — derives
 * deterministically from this spec, so the spec content keys the published
 * archive without running construction.
 *
 * The capture host posts this document to the local preparation endpoint and
 * the preparation child rebuilds the derived inputs from it. Embedded
 * parameter content keeps the identity honest: a specimen edit invalidates
 * the cache even when the preset module itself is not the input.
 */
export interface IHumanSkinPreparationSpec {
  /** Revision key identifying the shape input, as `IPrepareHumanSkinOptions.revision`. */
  revision: string;

  /** Skeleton id published in `skeleton.id`, as `IPrepareHumanSkinOptions.skeletonId`. */
  skeletonId?: string;

  /** The construction realization chord in metres (level of detail). */
  chord: number;

  /**
   * Optional per-face chord overrides keyed by construction node name,
   * metres, positive, matching `IAutoMovieConstructionRealization.IProps.chords`.
   */
  chords?: Readonly<Record<string, number>>;

  /**
   * Optional per-face display-grid tessellation overrides keyed by
   * construction node name. Trunk windows resolve after facial port placement.
   */
  grid?: Readonly<Record<string, IHumanMasterLodGrid>>;

  /** The eye and mouth piece tessellation chord in metres. */
  piecesChord: number;

  /** Optional eye-globe display-grid overrides keyed by face name (`eye.globe`). */
  eyeGrid?: Readonly<Record<string, IAutoMovieConstructionRealization.IFaceGrid>>;

  /** Optional mouth-piece realization chord, collar counts and display grids. */
  mouthLod?: IHumanSkinPreparationMouthLod;

  /** Optional registered jaw observations in the realized mouth's figure frame. */
  jaw?: IAutoMovieHumanPreparedSkinJaw.IRegistration;

  /** Skinning blend method, as `IPrepareHumanSkinOptions.method`. */
  method?: "linear" | "dual-quaternion";

  /** Include shape-scaled joint-driven corrective morph targets. */
  correctives?: boolean;

  /** Bake and resolve skin contact. */
  contact?: boolean;

  /** Transfer the MPFB2 body weights onto the driven-helper body rig. */
  bodyRig?: boolean;

  /**
   * Include the F64 material-coordinate chart in the encoded archive.
   * Defaults to `true`; set to `false` for draw-only archives that never call
   * `coordinate()`, `locate()`, or self-contact region measurement.
   */
  includeCoordinates?: boolean;

  /**
   * Digest of the assembly's fixed inputs, including the reference frames,
   * family geometry and attachment controls. The host verifies this against
   * the selected provider before constructing the requested skin.
   */
  specimenDigest: string;

  /** The specimen construction parameter preset content, as pure JSON data. */
  construction: IHumanBodyConstructionParams;
}
