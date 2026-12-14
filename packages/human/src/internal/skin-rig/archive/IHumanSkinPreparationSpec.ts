import type { IHumanBodyConstructionParams } from "../../native-body/construction-params/IHumanBodyConstructionParams";

/**
 * The complete pre-realization input of one realistic skin preparation: the
 * specimen's construction parameter preset content, the construction and
 * piece tessellation chords, and the static preparation flags. Everything
 * preparation also reads — the realized mesh, the segment frames, the mouth
 * anatomy, the face landmarks and the eye and mouth pieces — derives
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

  /** The eye and mouth piece tessellation chord in metres. */
  piecesChord: number;

  /** Skinning blend method, as `IPrepareHumanSkinOptions.method`. */
  method?: "linear" | "dual-quaternion";

  /** Include shape-scaled joint-driven corrective morph targets. */
  correctives?: boolean;

  /** Bake and resolve skin contact. */
  contact?: boolean;

  /** Transfer the MPFB2 body weights onto the driven-helper body rig. */
  bodyRig?: boolean;

  /** The specimen construction parameter preset content, as pure JSON data. */
  construction: IHumanBodyConstructionParams;
}
