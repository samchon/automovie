import { AutoMovieEngineViewSection } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieViewPart } from "@automovie/interface";

import { sectionAt } from "./sectionAt";

export function sideAt(
  part: IAutoMovieViewPart,
  y: number,
  x: number,
  sign: 1 | -1,
): AutoMovieVector3Tuple {
  const { section, frame, extents }: ReturnType<typeof sectionAt> = sectionAt(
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
    if (AutoMovieEngineViewSection.radius(section, phi)[0] * Math.cos(phi) > target)
      lo = mid;
    else hi = mid;
  }
  const phi: number = (sign * (lo + hi)) / 2;
  return [
    x,
    y,
    frame.origin[2] +
      AutoMovieEngineViewSection.radius(section, phi)[0] * Math.sin(phi),
  ];
}
