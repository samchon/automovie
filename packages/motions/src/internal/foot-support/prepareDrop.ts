import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * How far a leg lowers the hips at least, after the drop already asked.
 */
export function prepareDrop(
  reach: number,
): (
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3 | undefined,
  asked: number,
) => number {
  const square: number = reach * reach;
  return (
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3 | undefined,
    asked: number,
  ): number => {
    if (ankle === undefined) return asked;
    const across: number = Math.hypot(hip.x - ankle.x, hip.z - ankle.z);
    return across >= reach
      ? asked
      : Math.max(asked, hip.y - ankle.y - Math.sqrt(square - across * across));
  };
}
