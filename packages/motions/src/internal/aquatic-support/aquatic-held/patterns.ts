import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * The bones of each held arm: its chain and its hand's digits.
 */
export function patterns(sides: readonly AutoMovieHumanSide[]): RegExp[] {
  return sides.map(
    (side: AutoMovieHumanSide): RegExp =>
      new RegExp(
        `^${side}(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)`,
      ),
  );
}
