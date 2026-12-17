import type { AutoMovieExternalModelIngestProfile } from "@automovie/interface";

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
