import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootPrior,
} from "@automovie/interface";

import { AutoMovieHumanFootPrior } from "./AutoMovieHumanFootPrior";

/**
 * The foot's own frame from its three dimensions: the one place a person's
 * foot length, foot breadth and lateral malleolus height enter, and the one
 * normalisation every other piece reads its landmarks in.
 *
 * Normalised foot coordinates (shared by every person): `a` along the foot
 * axis from the rearmost point of the heel, in foot lengths; `u` across it from
 * the forefoot's medial extreme (0) to its lateral extreme (1), in foot
 * breadths; heights over the floor in millimetres, given by the caller as a
 * share of the foot length or of the lateral malleolus height, whichever the
 * landmark's basis is. The ankle's centre stands at the origin of the plan
 * (ANSUR II's ankle place, `AutoMovieHumanFootPrior.PRIOR.ankle`), and the
 * foot axis is turned out of forward by the prior's yaw (reference median),
 * the left foot lateral toward +Z.
 */
export namespace AutoMovieHumanFootFrame {
  /**
   * A foot's frame.
   *
   * @param d Dimensions in calibration millimetres, all positive.
   */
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
}
