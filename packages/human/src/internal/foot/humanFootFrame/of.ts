import type { AutoMovieVector3Tuple, IAutoMovieHumanFootFrame } from "@automovie/interface";
import { AutoMovieHumanFootPrior } from "../../../generation/AutoMovieHumanFootPrior";

export function of(
  d: IAutoMovieHumanFootFrame.IDimensions,
): IAutoMovieHumanFootFrame.IFrame {
  if (d.length <= 0 || d.breadth <= 0 || d.ankle <= 0)
    throw new Error("A foot needs positive dimensions");
  const c: number = Math.cos(AutoMovieHumanFootPrior.PRIOR.yaw);
  const s: number = Math.sin(AutoMovieHumanFootPrior.PRIOR.yaw);

  // The plan point of the foot's own coordinates, turned out by the yaw
  // about the ankle's centre.
  function at(a: number, u: number, y: number): AutoMovieVector3Tuple {
    const along: number =
      (a - AutoMovieHumanFootPrior.PRIOR.ankle[0]) * d.length;
    const across: number =
      (u - AutoMovieHumanFootPrior.PRIOR.ankle[1]) * d.breadth;
    return [along * c - across * s, y, along * s + across * c];
  }

  return {
    L: d.length,
    B: d.breadth,
    H: d.ankle,
    ring: AutoMovieHumanFootPrior.PRIOR.ring * d.ankle,
    at,
    lateral: [-s, 0, c],
  };
}
