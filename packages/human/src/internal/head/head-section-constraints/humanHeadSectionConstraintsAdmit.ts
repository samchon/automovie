import type { IAutoMovieHumanHeadSectionConstraints } from "@automovie/interface";

/**
 * Basic finite input bounds only. Actual positive curvature, representable G2
 * end domains and convexity remain separate engine premises; these bounds do
 * not prove residual continuity.
 */
export function humanHeadSectionConstraintsAdmit(
  extents: IAutoMovieHumanHeadSectionConstraints.Extents,
  shoulders: IAutoMovieHumanHeadSectionConstraints.Extents,
): void {
  if (
    !extents.every((value: number): boolean => value > 0) ||
    !shoulders.every((value: number): boolean => value > 0 && value < 1)
  )
    throw new Error(
      "Head point constraints require positive supports and shoulders inside (0,1)",
    );
}
