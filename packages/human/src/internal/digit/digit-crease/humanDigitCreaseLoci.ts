import type { IAutoMovieHumanDigitCrease } from "@automovie/interface";

/**
 * The creases' arc lengths along a finger from its joints, by Bridgman's
 * rule.
 *
 * @param joints Arc lengths of the finger's MCP, PIP and DIP along its line, mm.
 * @returns The four creases' arc lengths, distal first.
 */
export function humanDigitCreaseLoci(
  joints: IAutoMovieHumanDigitCrease.LociJoints,
): IAutoMovieHumanDigitCrease.LociResult {
  const [mcp, pip, dip] = joints;
  return [dip - 0.15 * (dip - pip), pip, (pip + mcp) / 2, mcp];
}
