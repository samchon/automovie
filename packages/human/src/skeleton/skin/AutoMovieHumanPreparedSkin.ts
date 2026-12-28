import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";

import type { IHumanAppearanceModel } from "../../internal/appearance-model/IHumanAppearanceModel";
import { dressHumanSkin } from "../../internal/appearance-model/dressHumanSkin";
import type { IHumanSkinSubStageProfile } from "../../internal/skin-rig/IHumanSkinSubStageProfile";
import type { IPrepareHumanSkinOptions } from "../../internal/skin-rig/IPrepareHumanSkinOptions";
import type { IRegisteredHumanConstruction } from "../../internal/skin-rig/IRegisteredHumanConstruction";
import type { IHumanSkinDecodeOptions } from "../../internal/skin-rig/archive/IHumanSkinDecodeOptions";
import type { IHumanSkinEncodeOptions } from "../../internal/skin-rig/archive/IHumanSkinEncodeOptions";
import type { IHumanSkinPreparationSpec } from "../../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import { decodeHumanSkin } from "../../internal/skin-rig/archive/decodeHumanSkin";
import { digestHumanSkin } from "../../internal/skin-rig/archive/digestHumanSkin";
import { digestHumanSkinSpec } from "../../internal/skin-rig/archive/digestHumanSkinSpec";
import { encodeHumanSkin } from "../../internal/skin-rig/archive/encodeHumanSkin";
import { prepareRegisteredHumanSkin } from "../../internal/skin-rig/prepareRegisteredHumanSkin";
import type { IAutoMovieHumanPartFactories } from "../../model";

/**
 * Prepare an immutable skinned realistic Human shape for zero-regeneration
 * posing across independent runtime instances.
 */
export namespace AutoMovieHumanPreparedSkin {
  /** Configuration when preparing a realistic Human skin. */
  export type IPrepareOptions = IPrepareHumanSkinOptions;

  /** A neutral skin registered on the skeleton of its person, to be bound to it. */
  export type IConstruction = IRegisteredHumanConstruction;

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

  /**
   * Identify a preparation by the content of its pre-realization spec, before
   * construction runs. The realized mesh, frames, mouth anatomy, landmarks
   * and pieces derive from the spec, so its content names the archive. A store
   * adds the program that prepared it. The result has the form `sha256:` followed by 64
   * lowercase hex digits.
   */
  export function specIdentity(spec: IPrepareSpec): string {
    return digestHumanSkinSpec(spec);
  }

  /**
   * Identify a preparation by the content of its inputs. A store adds the
   * program that prepared it.
   *
   * Use the same construction for this call and prepare. The result has the form `sha256:` followed by 64 lowercase hex digits.
   */
  export function identity(construction: IConstruction): string {
    return digestHumanSkin(construction);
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
   * @throws For excessive size, damage or a different input.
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
   * Prepare one immutable skinned realistic Human from its neutral skin,
   * registered on the skeleton of the person, as a production binds it. The bind
   * places every joint, so the two sides of a person may differ.
   *
   * A trim can leave points without incident triangles. The skin retains
   * only referenced vertices in source order, so locate attachments by their
   * material coordinates on the prepared surface.
   *
   * Turns each joint by the axes of the performance, evaluates the skin weights
   * and keeps the two lips distinct. Helpers along the limbs share their twist.
   * Disable contact to omit both baked and per-pose contact. The optional stage
   * observer receives elapsed milliseconds after each preparation stage. What
   * the binding does not do as asked stands in `constructionDiagnostics`.
   */
  export function prepare(
    construction: IConstruction,
  ): IAutoMovieHumanPreparedSkin {
    return prepareRegisteredHumanSkin(construction, "human-realistic").prepared;
  }

  /**
   * Draw one person's authored pigment, skin finish, irises, scalp hair, brows
   * and lashes into one model that carries its own images, to draw or export.
   *
   * The prepared skin is left alone, so one preparation serves any number of
   * appearances. `losses` names each quality the model cannot carry. A value
   * outside its range is drawn at the nearest one, and hair or lashes that cannot
   * be made as authored are drawn as near as they can be. `findings` names each.
   * Garments are separate and are not read.
   *
   * @param prepared Prepared skin, before or after its archive.
   * @param author Authored pigmentation and appearance. Either one left out
   *   keeps its prepared look and adds no part, material or image. The head
   *   gives the size of the iris and the pupil.
   * @param size Edge of the skin images in pixels. A smaller image gives the
   *   face coarser relief and marks. Omitted, it follows from the size of the
   *   person.
   */
  export function dress(
    prepared: IAutoMovieHumanPreparedSkin,
    author: Pick<IAutoMovieHumanParameters, "appearance" | "pigmentation"> & Partial<Pick<IAutoMovieHumanParameters, "head">>,
    size?: number,
    factories?: IAutoMovieHumanPartFactories,
  ): IDressedModel {
    const dressed = dressHumanSkin(prepared, author, size, factories);
    if (dressed.model === prepared.model) return dressed;
    const made = AutoMovieGeometryModel.assembleModel(dressed.model);
    if (!made.value)
      throw new RangeError("No part of the appearance could be assembled.", { cause: made });
    return {
      ...dressed,
      model: made.value,
      findings: [
        ...dressed.findings,
        ...[...made.success ? [] : made.errors, ...made.warnings ?? []].map(({ segments, reason }) => ({
          path: segments.join("."), reason,
        })),
      ],
    };
  }
}
