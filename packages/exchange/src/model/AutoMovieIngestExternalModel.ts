import type {
  AutoMovieExternalModelIngestProfile,
  AutoMovieGltfMotionInterpretationProfile,
  AutoMovieHumanoidBone,
  IAutoMovieExternalModelInspection,
  IAutoMovieExternalMotionAdoptionReceipt,
} from "@automovie/interface";

import { EXTERNAL_MODEL_PROFILES } from "../internal/gltf/EXTERNAL_MODEL_PROFILES";
import { MOTION_INTERPRETATION_PROFILE } from "../internal/gltf/MOTION_INTERPRETATION_PROFILE";
import { inspectExternalModelBytes } from "../internal/gltf/inspectExternalModelBytes";
import { isExternalModelProfile } from "../internal/gltf/isExternalModelProfile";
import { HUMANOID_ALIASES } from "../internal/gltf/rig/HUMANOID_ALIASES";
import { normalizeImportedBoneName } from "../internal/gltf/rig/normalizeImportedBoneName";

/** Admits external glTF, GLB and VRM bytes. */
export namespace AutoMovieIngestExternalModel {
  /**
   * Matches loaded node names when the source has no inspected joint indices.
   * Exact requested slots take precedence over the ingest profile's aliases.
   *
   * @param slots Humanoid slots requested by the target rig, in priority order.
   * @returns A resolver restricted to the requested slots.
   */
  export function boneResolver(
    slots: readonly AutoMovieHumanoidBone[],
  ): (name: string) => AutoMovieHumanoidBone | undefined {
    const direct: Map<string, AutoMovieHumanoidBone> = new Map();
    const requested: Set<AutoMovieHumanoidBone> = new Set(slots);
    for (const slot of slots) {
      const key: string = normalizeImportedBoneName(slot);
      if (!direct.has(key)) direct.set(key, slot);
    }
    return (name: string): AutoMovieHumanoidBone | undefined => {
      const key: string = normalizeImportedBoneName(name);
      const slot: AutoMovieHumanoidBone | undefined =
        direct.get(key) ?? HUMANOID_ALIASES.get(key);
      return slot !== undefined && requested.has(slot) ? slot : undefined;
    };
  }

  /** Frozen list of the four supported external-model profile literals. */
  export const profiles: readonly AutoMovieExternalModelIngestProfile[] = EXTERNAL_MODEL_PROFILES;

  /**
   * Spatial interpretation for glTF motion: metres, right-handed and Y-up,
   * without implicit conversion. No geometry-validity claim follows from the label.
   */
  export const motionInterpretationProfile: AutoMovieGltfMotionInterpretationProfile = MOTION_INTERPRETATION_PROFILE;

  /**
   * Checks whether a value exactly matches a supported profile literal.
   *
   * @param value Candidate profile value.
   * @returns Whether it exactly matches a supported profile.
   */
  export function isProfile(
    value: unknown,
  ): value is AutoMovieExternalModelIngestProfile {
    return isExternalModelProfile(value);
  }

  /**
   * Checks resident model bytes against a caller-selected ingest profile.
   *
   * The case-insensitive path suffix selects glTF JSON, GLB or VRM. Supply a
   * resolver when external buffers or images are referenced. This validates the
   * structure and byte ranges consumed by the selected profile. A host still
   * owns full material, texture and image decoding.
   *
   * @param props Inspection options and resident bytes.
   * @returns Detached structural, resource and applicable motion facts.
   * @throws On the first unsupported container, profile or malformed field.
   */
  export function inspectBytes(
    props: IAutoMovieExternalModelInspection.IProps,
  ): IAutoMovieExternalModelInspection {
    return inspectExternalModelBytes(props);
  }
}
