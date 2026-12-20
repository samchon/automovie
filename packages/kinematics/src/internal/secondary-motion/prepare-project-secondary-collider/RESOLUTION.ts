import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Width of the capsule's escape-arc bracket: binary64's resolution of one, 53
 * halvings of the whole arc.
 */
export const RESOLUTION: number = powBinary64(2, -53);
