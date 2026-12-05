import type { IAutoMovieHeightSurface, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Squared XZ ramp span below this square-metre threshold reads as flat.
 */
const MIN_RAMP_AXIS: number = 1e-9;

/**
 * Prepare the two-anchor spelling of a level or single-plane patch.
 */
export function prepareAnchoredHeight(
  surface: IAutoMovieHeightSurface,
): (x: number, z: number) => number {
  const anchor: IAutoMovieVector3 | undefined = surface.anchor;
  if (anchor === undefined) return (): number => 0;
  const rampTo: IAutoMovieVector3 | null = surface.rampTo ?? null;
  if (rampTo === null) return (): number => anchor.y;
  const ax: number = rampTo.x - anchor.x;
  const az: number = rampTo.z - anchor.z;
  const span: number = ax * ax + az * az;
  if (span < MIN_RAMP_AXIS) return (): number => anchor.y;
  const rise: number = rampTo.y - anchor.y;
  return (x: number, z: number): number => {
    const along: number = ((x - anchor.x) * ax + (z - anchor.z) * az) / span;
    return anchor.y + along * rise;
  };
}
