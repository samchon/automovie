import type { IAutoMovieMesh } from "@automovie/interface";

/** A member of the mesh contract that is a flat array of numbers. */
export type MeshStreamName = {
  [K in keyof Required<IAutoMovieMesh>]: NonNullable<IAutoMovieMesh[K]> extends ArrayLike<number> ? K : never;
}[keyof IAutoMovieMesh];
