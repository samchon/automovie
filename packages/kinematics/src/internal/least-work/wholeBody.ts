import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/** Name the root and every coordinate of a body. */
export function wholeBody(
  { bodies }: IAutoMovieResolvedStaging,
  body: number,
): IAutoMovieResolvedPart.IUnknown {
  return {
    body,
    root: true,
    coordinates: Int32Array.from(bodies[body]!.rig.coordinates.keys()),
  };
}
