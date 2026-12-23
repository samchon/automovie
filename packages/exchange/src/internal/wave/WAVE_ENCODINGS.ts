import type { IAutoMovieProductionWaveSourceFormat } from "@automovie/interface";

/** Kind and container of the samples that each encoding names. */
export const WAVE_ENCODINGS: Readonly<
  Record<
    IAutoMovieProductionWaveSourceFormat.Encoding,
    { readonly type: "integer" | "float"; readonly containerBits: number }
  >
> = {
  "pcm-u8": { type: "integer", containerBits: 8 },
  "pcm-s16le": { type: "integer", containerBits: 16 },
  "pcm-s24le": { type: "integer", containerBits: 24 },
  "pcm-s32le": { type: "integer", containerBits: 32 },
  "float-f32le": { type: "float", containerBits: 32 },
  "float-f64le": { type: "float", containerBits: 64 },
};
