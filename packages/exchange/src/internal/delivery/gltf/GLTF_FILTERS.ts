import type { IAutoMovieTextureReference } from "@automovie/interface";

import type { IGltfSampler } from "./IGltfSampler";

/**
 * Filter codes. A code of `mag` has the same meaning in `min`.
 *
 * @reference glTF 2.0, section 5.26 "Sampler", https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#reference-sampler
 */
export const GLTF_FILTERS: {
  readonly min: Readonly<
    Record<
      IAutoMovieTextureReference.ISampler["minFilter"],
      IGltfSampler["minFilter"]
    >
  >;
  readonly mag: Readonly<
    Record<
      IAutoMovieTextureReference.ISampler["magFilter"],
      IGltfSampler["magFilter"]
    >
  >;
} = {
  min: {
    nearest: 9728,
    linear: 9729,
    nearestMipmapLinear: 9986,
    linearMipmapLinear: 9987,
  },
  mag: { nearest: 9728, linear: 9729 },
};
