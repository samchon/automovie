import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * An indexed rigid mesh that tennis strips accumulate into: XYZ vertices in
 * metres, with normals derived from the wound triangles.
 */
export type ITennisStripMesh = IAutoMovieMesh & { indices: number[] };
