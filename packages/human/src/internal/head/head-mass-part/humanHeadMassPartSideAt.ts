import { AutoMovieGeometryViewSection } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadMassPartSectionAt } from "./humanHeadMassPartSectionAt";

/**
 * Scalp point on the identical original level section, at a chosen X/Y.
 * A lateral line is the explicit geometric direction used for the ear's
 * p2 datum; Cho Figure 1 does not specify a world-space normal formula.
 * This evaluates the authored section, never a realized parent mesh.
 */
export function humanHeadMassPartSideAt(
  part: IAutoMovieViewPart,
  y: number,
  x: number,
  sign: 1 | -1,
  at: typeof humanHeadMassPartSectionAt = humanHeadMassPartSectionAt,
): AutoMovieVector3Tuple {
  const { section, frame, extents }: ReturnType<typeof humanHeadMassPartSectionAt> = at(
    part,
    y,
  );
  const target: number = x - frame.origin[0];
  if (target > extents[0] || target < -extents[2])
    throw new Error(
      `Ear scalp datum X ${x} is outside its original section at ${y}`,
    );
  let lo: number = target >= 0 ? 0 : Math.PI / 2;
  let hi: number = target >= 0 ? Math.PI / 2 : Math.PI;
  for (let k: number = 0; k < 50; k++) {
    const mid: number = (lo + hi) / 2;
    const phi: number = sign * mid;
    if (
      AutoMovieGeometryViewSection.radius(section, phi)[0] * Math.cos(phi) >
      target
    )
      lo = mid;
    else hi = mid;
  }
  const phi: number = (sign * (lo + hi)) / 2;
  return [
    x,
    y,
    frame.origin[2] +
      AutoMovieGeometryViewSection.radius(section, phi)[0] * Math.sin(phi),
  ];
}
