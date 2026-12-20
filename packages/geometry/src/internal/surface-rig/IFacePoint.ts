import type { IAutoMovieSurfaceCoordinate } from "@automovie/interface";

/**
 * A point in a face's or a band quad's own `s`, `t` coordinates.
 */
export type IFacePoint = Pick<IAutoMovieSurfaceCoordinate, "s" | "t">;
