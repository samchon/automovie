import { AutoMovieGeometryMath } from "@automovie/geometry";

/** The normal binary32 range, with 23 stored fraction bits and exponent bias 127. */
export const GLTF_FLOAT = {
  smallest: AutoMovieGeometryMath.pow(2, -126),
  largest: (2 - 1 / (1 << 23)) * AutoMovieGeometryMath.pow(2, 127),
} as const;
