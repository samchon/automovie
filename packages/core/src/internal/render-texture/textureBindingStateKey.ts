import type {
  AutoMovieTextureBinding,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import type { ITextureBindingStateKeySampler } from "./ITextureBindingStateKeySampler";

export function textureBindingStateKey(
  binding: AutoMovieTextureBinding,
  legacyColorSpace: "srgb" | "linear" | "linear-environment",
  sourceSampler?: IAutoMovieTextureReference["sampler"],
  sourceSamplerState?: string | null,
): string {
  const reference: IAutoMovieTextureReference | undefined =
    typeof binding === "string" ? undefined : binding;
  const sampler: ITextureBindingStateKeySampler | undefined =
    reference?.sampler ?? sourceSampler;
  return JSON.stringify([
    reference?.colorSpace ?? legacyColorSpace,
    sampler === undefined
      ? (sourceSamplerState ?? "source-sampler")
      : [sampler.wrapS, sampler.wrapT, sampler.minFilter, sampler.magFilter],
  ]);
}
