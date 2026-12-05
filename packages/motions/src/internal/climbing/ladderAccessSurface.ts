import type { IAutoMovieAffordance } from "@automovie/interface";
import type { IProp as ILadderAccessSurfaceProp } from "./ladder-access-surface/IProp";
import type { ISurface as ILadderAccessSurfaceSurface } from "./ladder-access-surface/ISurface";

/**
 * Read the fixed rectangular support that admits a ladder landing.
 */
export function ladderAccessSurface(
  prop: ILadderAccessSurfaceProp,
  point: string,
): ILadderAccessSurfaceSurface | undefined {
  if (
    prop.fixed !== true ||
    prop.motion !== undefined ||
    prop.hasArticulations === true
  )
    return undefined;
  const surface: IAutoMovieAffordance | undefined = prop.affordances?.find(
    (candidate: IAutoMovieAffordance): boolean =>
      candidate.id === point && candidate.kind === "surface",
  );
  if (surface?.width === undefined || surface.depth === undefined)
    return undefined;
  return { ...surface, width: surface.width, depth: surface.depth };
}
