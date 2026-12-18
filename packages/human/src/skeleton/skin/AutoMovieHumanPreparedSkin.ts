import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanBodyLaw,
  IAutoMovieHumanBodyPreparation,
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { AutoMovieHumanHeadEyeMargin } from "../../generation/head/eye/AutoMovieHumanHeadEyeMargin";
import type { IHumanAppearanceModel } from "../../internal/appearance-model/IHumanAppearanceModel";
import { dressHumanSkin } from "../../internal/appearance-model/dressHumanSkin";
import { humanBodyLawSurface } from "../../internal/body-anatomy/body-law/humanBodyLawSurface";
import type { IHumanSkinSubStageProfile } from "../../internal/skin-rig/IHumanSkinSubStageProfile";
import type { IPrepareHumanSkinOptions } from "../../internal/skin-rig/IPrepareHumanSkinOptions";
import type { IHumanSkinDecodeOptions } from "../../internal/skin-rig/archive/IHumanSkinDecodeOptions";
import type { IHumanSkinEncodeOptions } from "../../internal/skin-rig/archive/IHumanSkinEncodeOptions";
import type { IHumanSkinPreparationSpec } from "../../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import { PREPARED_SKIN_VERSION } from "../../internal/skin-rig/archive/PREPARED_SKIN_VERSION";
import { decodeHumanSkin } from "../../internal/skin-rig/archive/decodeHumanSkin";
import { digestHumanSkin } from "../../internal/skin-rig/archive/digestHumanSkin";
import { digestHumanSkinSpec } from "../../internal/skin-rig/archive/digestHumanSkinSpec";
import { encodeHumanSkin } from "../../internal/skin-rig/archive/encodeHumanSkin";
import { prepareHumanSkin } from "../../internal/skin-rig/prepareHumanSkin";
import { registerHumanBodyEyes } from "../../internal/skin-rig/registerHumanBodyEyes";
import { registerHumanBodyFace } from "../../internal/skin-rig/registerHumanBodyFace";
import { registerHumanBodyFrames } from "../../internal/skin-rig/registerHumanBodyFrames";
import { registerHumanBodyMesh } from "../../internal/skin-rig/registerHumanBodyMesh";

/**
 * Prepare an immutable skinned realistic Human shape for zero-regeneration
 * posing across independent runtime instances.
 */
export namespace AutoMovieHumanPreparedSkin {
  /** Configuration when preparing a realistic Human skin. */
  export type IPrepareOptions = IPrepareHumanSkinOptions;

  /** The pre-realization root input of one realistic skin preparation. */
  export type IPrepareSpec = IHumanSkinPreparationSpec;

  /** Options controlling optional payload sections in a prepared skin archive. */
  export type IEncodeOptions = IHumanSkinEncodeOptions;

  /** Options controlling prepared skin archive decoding. */
  export type IDecodeOptions = IHumanSkinDecodeOptions;

  /** Bounded opt-in sub-stage profiling entry for cold preparation and encoding. */
  export type ISubStageProfile = IHumanSkinSubStageProfile;

  /** One person's model with the authored appearance, and what it cannot carry. */
  export type IDressedModel = IHumanAppearanceModel;

  /** Partition stored preparations by this version before looking up an identity. */
  export const version: number = PREPARED_SKIN_VERSION;

  /**
   * Prepare the neutral body and both rigid globes from the same calibrated
   * apertures. Pass mesh, frames and options to prepare and identity. Oral
   * anatomy describes a closed mouth without articulated interior pieces.
   */
  export function bodyInputs(
    body: IAutoMovieHumanBodyLaw.IDefinition,
    detail: "reference" | "master" = "reference",
  ): {
    mesh: IAutoMovieConstructionRealization.IMesh;
    frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
    options: IPrepareOptions;
  } {
    const plan = AutoMovieHumanHeadEyeMargin.prepareBody(body, detail);
    const lidMargins: Record<string, { anterior: number; posterior: number }> = {};
    const mesh = bodyMesh(
      humanBodyLawSurface(body, detail, plan, (owner, anterior, posterior) => {
        lidMargins[owner] = { anterior, posterior };
      }),
    );
    const { frames, leftFrames } = bodyFrames(body.prepared);
    const eyePieces = registerHumanBodyEyes(plan.openings.lids, detail);
    return {
      mesh,
      frames,
      options: { leftFrames, eyePieces, lidMargins, ...bodyFace(body.prepared) },
    };
  }

  /**
   * Register both sides of a body-law preparation in skin space (+Z right).
   * Pass `frames` to prepare and `leftFrames` in its options. These maps
   * describe the 55-bone rig's segment inputs in millimetres. The rig groups
   * each foot's five metatarsal heads under one toe pivot. Its articulated
   * head and jaw use the eye span and oral anatomy separately.
   */
  export function bodyFrames(
    body: IAutoMovieHumanBodyPreparation.IOutput,
  ): {
    frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
    leftFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
  } {
    return registerHumanBodyFrames(body);
  }

  /**
   * Register both eye margins, facial landmarks and closed oral anatomy from
   * the same preparation as bodyFrames. Spread the result into prepare options.
   * The crease locations estimate the deepest profile recess between landmarks.
   * This does not build a mouth opening, lining or independent eye meshes.
   */
  export function bodyFace(
    body: IAutoMovieHumanBodyPreparation.IOutput,
  ): Pick<IPrepareOptions, "mouth" | "faceLandmarks"> {
    return registerHumanBodyFace(body);
  }

  /**
   * Register a body-law realization in the same +Z right skin space as
   * bodyFrames. The returned mesh owns its arrays. Supply face and mouth
   * measurements in this space as well.
   */
  export function bodyMesh(
    mesh: IAutoMovieConstructionRealization.IMesh,
  ): IAutoMovieConstructionRealization.IMesh {
    return registerHumanBodyMesh(mesh);
  }

  /**
   * Identify a preparation by the content of its pre-realization spec, before
   * construction runs. The realized mesh, frames, mouth anatomy, landmarks
   * and pieces derive deterministically from the spec, so the spec content —
   * with the preparation version and every source data table — keys the
   * published archive. The result has the form `sha256:` followed by 64
   * lowercase hex digits.
   */
  export function specIdentity(spec: IPrepareSpec): string {
    return digestHumanSkinSpec(spec);
  }

  /**
   * Identify a preparation by the content of its inputs and source tables.
   *
   * Use the same mesh, segment frames and options for this call and prepare.
   * The result has the form `sha256:` followed by 64 lowercase hex digits.
   */
  export function identity(
    mesh: IAutoMovieConstructionRealization.IMesh,
    frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
    options: IPrepareOptions,
  ): string {
    return digestHumanSkin(mesh, frames, options);
  }

  /**
   * Encode a prepared skin for a trusted local store.
   *
   * Supply the identity computed from the same inputs and a positive safe
   * integer byte budget. The result owns its storage. Stage timings describe
   * the current run and stay out of the archive.
   *
   * @throws For invalid identity syntax or a budget smaller than the archive.
   */
  export function encode(
    prepared: IAutoMovieHumanPreparedSkin,
    identity: string,
    maximumBytes: number,
    options?: IEncodeOptions,
  ): Uint8Array<ArrayBuffer> {
    return encodeHumanSkin(prepared, identity, maximumBytes, options);
  }

  /**
   * Restore the skin, its coordinate lookup and its instance factory.
   *
   * Pass the expected input identity and a positive safe integer byte budget.
   * The loaded skin owns its arrays and has no preparation stages. The digest
   * detects corruption. Only read archives from a trusted host.
   *
   * @throws For excessive size, damage, a stale version or a different input.
   */
  export function decode(
    bytes: Uint8Array,
    identity: string,
    maximumBytes: number,
    options?: IDecodeOptions,
  ): IAutoMovieHumanPreparedSkin {
    return decodeHumanSkin(bytes, identity, maximumBytes, options);
  }

  /**
   * Prepare one immutable skinned realistic Human from its realized neutral
   * skin mesh and anatomical segment frames. Supply axial and right frames
   * in millimetres (+X forward, +Y up, +Z right). For asymmetric anatomy,
   * pass the left eye, limb and digit frames in `options.leftFrames` using
   * the same keys and world basis. Otherwise the right side is mirrored.
   *
   * A trim can leave points without incident triangles. The skin retains
   * only referenced vertices in source order, so locate attachments by their
   * material coordinates on the prepared surface.
   *
   * Derives the 55-bone skeleton, evaluates skin weights and welds seam
   * duplicates while keeping the two lips distinct. By default six roll
   * helpers distribute twist. The optional body rig replaces them and the
   * default body corrective shapes with twist helpers. Disable contact to
   * omit both baked and per-pose contact. The optional stage observer
   * receives elapsed milliseconds after each preparation stage.
   */
  export function prepare(
    mesh: Pick<
      IAutoMovieConstructionRealization.IMesh,
      "positions" | "indices" | "coordinates" | "owners"
    >,
    frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
    options: IPrepareOptions,
  ): IAutoMovieHumanPreparedSkin {
    return prepareHumanSkin(mesh, frames, options);
  }

  /**
   * Draw one person's authored pigment, skin finish, irises, scalp hair, brows
   * and lashes into one model that carries its own images, to draw or export.
   *
   * The prepared skin is left alone, so one preparation serves any number of
   * appearances. `losses` names each quality the model cannot carry. Garments
   * are separate and are not read.
   *
   * @param prepared Prepared skin, before or after its archive.
   * @param author Authored pigmentation and appearance. Either one left out
   *   keeps its prepared look and adds no part, material or image.
   * @param size Edge of the skin images in pixels. A smaller image gives the
   *   face coarser relief and marks.
   * @default 4096
   * @throws {RangeError} For a value outside the contracts, hair or lashes that
   *   cannot be made, or an image too small for the face.
   */
  export function dress(
    prepared: IAutoMovieHumanPreparedSkin,
    author: Pick<IAutoMovieHumanParameters, "appearance" | "pigmentation">,
    size?: number,
  ): IDressedModel {
    return dressHumanSkin(prepared, author, size);
  }
}
