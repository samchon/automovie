import type {
  IAutoMovieHumanTrunkFeature,
  IAutoMovieHumanTrunkReliefNet,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { HUMAN_TRUNK_RELIEF_NET_COUNT } from "../../../internal/trunk/trunk-relief-net/HUMAN_TRUNK_RELIEF_NET_COUNT";
import { humanTrunkReliefNetFromFeature } from "../../../internal/trunk/trunk-relief-net/humanTrunkReliefNetFromFeature";
import { humanTrunkReliefNetMirror } from "../../../internal/trunk/trunk-relief-net/humanTrunkReliefNetMirror";

/**
 * The merge of a feature into the trunk: a relief window over the trunk's
 * chart whose control net is the feature's height sampled at the base surface.
 *
 * A window's net has its three outer rings zero (`IAutoMovieLoftRelief`), so
 * the relief's height, slope and curvature vanish at the window's edge (rule
 * J7). With n controls control k peaks at the window fraction `(k - 1) / (n -
 * 3)`, so the inner controls `3 .. n - 4` span `2 / (n - 3)` to `(n - 5) / (n -
 * 3)` of the window. The window is therefore the feature's footprint grown by
 * `2 / (n - 7)` of its length on each side, so the first and last inner
 * controls stand on the footprint's edge, where the feature's own profile
 * meets the wall C2, and no inner control is cut while the feature still
 * stands. Where the grown window would cross one of the chart's ends (the
 * crotch ring, the neck's ring, both shared with a neighbour), it stops there
 * and the feature is drawn toward its apex on that side, so its edge still
 * falls on the first inner control. The evaluated cubic B-spline of a sampled
 * net is a little lower than the samples, so the net is scaled until the
 * relief reaches the feature's extreme height at its apex.
 */
export namespace AutoMovieHumanTrunkReliefNet {
  /** Controls across each direction of a trunk window. */
  export const COUNT = HUMAN_TRUNK_RELIEF_NET_COUNT;

  /**
   * A relief window from a feature.
   *
   * @param name The relief's name.
   * @param feature The feature in its own frame.
   * @param window Where the window lies on the chart.
   * @param base The chart's base surface.
   * @returns The relief; its axis is the feature's own.
   */
  export function fromFeature(
    name: string,
    feature: IAutoMovieHumanTrunkFeature,
    window: IAutoMovieHumanTrunkReliefNet.IWindow,
    base: IAutoMovieHumanTrunkReliefNet.IBase,
  ): IAutoMovieLoftRelief {
    return humanTrunkReliefNetFromFeature(name, feature, window, base);
  }

  /**
   * A left window reflected onto the right (rule J6): phases `2 pi - t`, the
   * net's columns reversed, the axis' z negated.
   *
   * @param relief The left relief.
   * @param name The right relief's name.
   * @returns The right relief.
   */
  export function mirror(
    relief: IAutoMovieLoftRelief,
    name: string,
  ): IAutoMovieLoftRelief {
    return humanTrunkReliefNetMirror(relief, name);
  }
}
