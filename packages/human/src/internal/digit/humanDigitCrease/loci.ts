import type { IAutoMovieHumanDigitCrease } from "@automovie/interface";

export function loci(
  joints: IAutoMovieHumanDigitCrease.LociJoints,
): IAutoMovieHumanDigitCrease.LociResult {
  const [mcp, pip, dip] = joints;
  return [dip - 0.15 * (dip - pip), pip, (pip + mcp) / 2, mcp];
}
