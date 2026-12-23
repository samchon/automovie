import type { IAutoMovieTextureReference } from "@automovie/interface";

import type { IGltfSampler } from "./IGltfSampler";

/**
 * Wrap mode codes.
 *
 * @reference glTF 2.0, section 5.26 "Sampler", https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#reference-sampler
 */
export const GLTF_WRAPS: Readonly<
  Record<IAutoMovieTextureReference.ISampler["wrapS"], IGltfSampler["wrapS"]>
> = { clamp: 33071, repeat: 10497, mirror: 33648 };
