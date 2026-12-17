import type { IAutoMovieModelLengthShare } from "@automovie/interface";

/**
 * The depth of a dome at the end of a bar or tube, metres; zero for a flat end.
 *
 * @param length The length a share is taken of, metres.
 * @throws {Error} If the depth is negative or not finite.
 */
export function measureModelDome(
  dome: number | IAutoMovieModelLengthShare | undefined,
  length: number,
): number {
  const depth: number =
    typeof dome === "object" ? dome.share * length : (dome ?? 0);
  if (!(depth >= 0 && depth < Infinity))
    throw new Error(`its dome's depth of ${depth} is no length`);
  return depth;
}
