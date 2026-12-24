import type {
  AutoMovieExternalModelIngestProfile,
  AutoMovieGltfMotionInterpretationProfile,
  IAutoMovieExternalModelInspection,
  IAutoMovieExternalMotionAdoptionReceipt,
} from "@automovie/interface";

import { EXTERNAL_MODEL_PROFILES } from "../internal/gltf/EXTERNAL_MODEL_PROFILES";
import { MOTION_INTERPRETATION_PROFILE } from "../internal/gltf/MOTION_INTERPRETATION_PROFILE";
import { inspectExternalModelBytes } from "../internal/gltf/inspectExternalModelBytes";
import { isExternalModelProfile } from "../internal/gltf/isExternalModelProfile";
import { adoptExternalModelMotion } from "../internal/gltf/rig/adoptExternalModelMotion";
import { humanoidBoneOfName } from "../internal/gltf/rig/humanoidBoneOfName";
import { resolveJointName } from "../internal/joint-names/resolveJointName";

/** Reads external glTF, GLB and VRM bytes and validates authored motion use. */
export namespace AutoMovieIngestExternalModel {
  /**
   * Matches loaded node names when the source has no inspected joint indices.
   *
   * A requested joint's own name comes first, then what `jointOf` reads.
   *
   * @param joints Joints of the target rig, of any body, in priority order.
   * @param jointOf Reads other names of the joints. Common names of human bones by
   *   default, which another body replaces with its own.
   * @returns A resolver restricted to the requested joints.
   */
  export function boneResolver<Joint extends string>(
    joints: readonly Joint[],
    jointOf: (name: string) => string | undefined = humanoidBoneOfName,
  ): (name: string) => Joint | undefined {
    return resolveJointName(joints, jointOf);
  }

  /** Frozen list of the four supported external-model profile literals. */
  export const profiles: readonly AutoMovieExternalModelIngestProfile[] = EXTERNAL_MODEL_PROFILES;

  /**
   * Spatial interpretation for glTF motion: metres, right-handed and Y-up,
   * without implicit conversion. Inspection and adoption share it, and no
   * geometry-validity claim follows from the label.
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
   * Reads resident model bytes for the use that a caller-selected profile names.
   *
   * The bytes tell glTF JSON from GLB, whatever the path ends in. Supply a resolver
   * when external buffers or images are referenced. A part that breaks the format is
   * mended or left out. The findings name it, and whatever the file lacks for the use. A
   * host still owns full material, texture and image decoding.
   *
   * @param props Inspection options and resident bytes.
   * @returns Detached structural, resource and applicable motion facts.
   * @throws On an unknown profile or bytes that are no glTF 2.0 container.
   */
  export function inspectBytes(
    props: IAutoMovieExternalModelInspection.IProps,
  ): IAutoMovieExternalModelInspection {
    return inspectExternalModelBytes(props);
  }

  /**
   * Validates an authored motion handoff and returns a detached receipt.
   *
   * Use an unmodified `gltf-motion-v1` inspection and the identity of those
   * same bytes. The caller binds the SHA-256 digest to the bytes. Adoption
   * checks its spelling, path and byte length. Supply the source rig and
   * explicit mapping for each animated node. Mapped parents and rests must
   * match the inspected hierarchy by exact comparison. The rig may be of any body
   * and have several roots. The take keeps every translation, rotation, scale and
   * weight channel of a mapped node.
   *
   * Native use omits target identity and translation scale. Retarget use
   * supplies a non-blank target and finite positive dimensionless scale.
   *
   * @param props Inspection, source identity, and adoption decision.
   * @returns An owned copy of the source identity, take and admitted handoff.
   * @throws On inconsistent provenance, an invalid map or rest, an unsupported
   *   track, or options outside the selected mode.
   */
  export function adoptMotion(
    props: IAutoMovieExternalMotionAdoptionReceipt.IProps,
  ): IAutoMovieExternalMotionAdoptionReceipt {
    return adoptExternalModelMotion(props);
  }
}
