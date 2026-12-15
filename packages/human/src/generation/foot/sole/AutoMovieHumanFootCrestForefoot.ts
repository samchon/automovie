import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
} from "@automovie/interface";

import { humanFootCrestForefootKnots } from "../../../internal/foot/foot-crest-forefoot/humanFootCrestForefootKnots";
import { humanFootCrestForefootPrepareAcross } from "../../../internal/foot/foot-crest-forefoot/humanFootCrestForefootPrepareAcross";
import { humanFootCrestForefootPrepareDepth } from "../../../internal/foot/foot-crest-forefoot/humanFootCrestForefootPrepareDepth";

/**
 * The instep's crest over the forefoot: the dorsal profile of the foot from the
 * first toe web back over the metatarsals to the midfoot (a = 0.86 to 0.5), the
 * summit line of each section. Own centre: the second metatarsal head, the
 * line's highest and most constant part. Its knots are reference medians (over
 * f1, f2, m1 and m2, read by exact plane cuts of their left feet), `[a, u, y / L]`
 * in foot lengths and breadths and foot lengths, awaiting a published value.
 */
export namespace AutoMovieHumanFootCrestForefoot {
  /**
   * The region's knots as world points, front to back.
   *
   * @param frame The foot's frame.
   */
  export function knots(
    frame: IAutoMovieHumanFootFrame.IFrame,
  ): AutoMovieVector3Tuple[] {
    return humanFootCrestForefootKnots(frame);
  }

  /**
   * The crest's height over the floor at a place along the foot, in foot
   * lengths: the monotone cubic through the region's knots, which the web line
   * reads to move each cleft back by its margin radius.
   *
   * @returns The height by distance from the rearmost point, in foot lengths.
   */
  export function prepareDepth(): (a: number) => number {
    return humanFootCrestForefootPrepareDepth();
  }

  /**
   * The crest's across place at a place along the foot, in foot breadths
   * from the forefoot's medial extreme: the monotone cubic through the
   * region's knots.
   *
   * @returns The across place by distance from the rearmost point, in foot lengths.
   */
  export function prepareAcross(): (a: number) => number {
    return humanFootCrestForefootPrepareAcross();
  }
}
