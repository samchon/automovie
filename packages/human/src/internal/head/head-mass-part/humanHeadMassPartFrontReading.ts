import { AutoMovieGeometryMath, AutoMovieGeometryViewSection } from "@automovie/geometry";
import type {
  IAutoMovieViewCurves,
  IAutoMovieViewOutline,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanHeadMassPartFrontReadingResult } from "./IHumanHeadMassPartFrontReadingResult";
import { humanHeadMassPartSectionAt } from "./humanHeadMassPartSectionAt";

/**
 * One actual front point and its analytic planar curvature share the original
 * section and inverse.
 */
export function humanHeadMassPartFrontReading(
  part: IAutoMovieViewPart,
  y: number,
  z: number,
  source?: IAutoMovieViewCurves.IResult,
  fullness?: Map<IAutoMovieViewPart.IOutline, IAutoMovieViewOutline.IOutline>,
): IHumanHeadMassPartFrontReadingResult {
  const { section, frame, extents }: ReturnType<typeof humanHeadMassPartSectionAt> = humanHeadMassPartSectionAt(
    part,
    y,
    source,
    fullness,
  );
  const centre: number = frame.origin[0];
  const side: number = extents[1];
  const target: number = Math.abs(z - frame.origin[2]);
  if (target > side)
    throw new Error(
      `Head attachment lateral place ${z} is outside its source section at ${y}`,
    );
  function lateral(phi: number): number {
    return AutoMovieGeometryViewSection.radius(section, phi)[0] * Math.sin(phi);
  }
  let lo: number = 0;
  let hi: number = Math.PI / 2;
  for (let k: number = 0; k < 50; k++) {
    const mid: number = (lo + hi) / 2;
    if (lateral(mid) < target) lo = mid;
    else hi = mid;
  }
  const phi: number = target === side ? Math.PI / 2 : (lo + hi) / 2;
  const [r, first, second]: [number, number, number] =
    AutoMovieGeometryViewSection.radius(section, phi);
  const turn: number = r * r + 2 * first * first - r * second;
  if (turn <= 0)
    throw new Error(
      `Head attachment has no positive transverse curvature at ${y}/${z}`,
    );
  return {
    forward: centre + r * Math.cos(phi),
    radius: AutoMovieGeometryMath.pow(r * r + first * first, 1.5) / turn,
  };
}
