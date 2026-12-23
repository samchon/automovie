import type {
  IAutoMovieHeightSurface,
  IAutoMovieVector3,
} from "@automovie/interface";


/**
 * Prepare the two-anchor spelling of a level or single-plane patch.
 *
 * A second anchor straight above or below the first gives no direction to climb
 * in, so the patch stays level. Any other one does, however close it stands.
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
  const run: number = Math.hypot(ax, az);
  if (run === 0) return (): number => anchor.y;
  const towardX: number = ax / run;
  const towardZ: number = az / run;
  const climb: number = (rampTo.y - anchor.y) / run;
  return (x: number, z: number): number => {
    const along: number = (x - anchor.x) * towardX + (z - anchor.z) * towardZ;
    return anchor.y + along * climb;
  };
}
