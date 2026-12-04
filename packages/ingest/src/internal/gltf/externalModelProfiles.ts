import type {
  AutoMovieExternalModelIngestProfile,
  AutoMovieGltfMotionInterpretationProfile,
} from "@automovie/interface";

export const EXTERNAL_MODEL_PROFILES: readonly AutoMovieExternalModelIngestProfile[] =
  // The complete Record over the closed union supplies exactly four own keys
  // in declaration order, so the list cannot drift from the union.
  Object.freeze(
    Object.keys({
      "gltf-static-v1": true,
      "gltf-humanoid-v1": true,
      "gltf-motion-v1": true,
      "vrm-humanoid-v1": true,
    } satisfies Record<
      AutoMovieExternalModelIngestProfile,
      true
    >) as AutoMovieExternalModelIngestProfile[],
  );

export const MOTION_INTERPRETATION_PROFILE: AutoMovieGltfMotionInterpretationProfile =
  "gltf-2.0-meter-right-handed-y-up";

export function isExternalModelProfile(
  value: unknown,
): value is AutoMovieExternalModelIngestProfile {
  /*
   * Whether an untyped selection, such as a command-line or manifest value, names
   * one supported ingest profile exactly.
   *
   * Only an exact element of the frozen profile list passes, so `toString` and
   * other inherited names are refused.
   * Parameter value: Candidate selection of any type.
   * Returns: `true` when `value` is one of the profile literals.
   */
  return (
    typeof value === "string" &&
    EXTERNAL_MODEL_PROFILES.includes(
      value as AutoMovieExternalModelIngestProfile,
    )
  );
}
