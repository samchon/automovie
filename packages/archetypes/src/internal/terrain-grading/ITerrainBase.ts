import type { IAutoMovieHeightRule } from "@automovie/interface";

import type { ITerrainGradePoint } from "./ITerrainGradePoint";

/**
 * The base relief before grades: an analytic rule or a sampler with its first
 * bake pitch.
 */
export interface ITerrainBase {
  /**
   * The analytic rule of level or planar relief; undefined when the relief must
   * be baked.
   */
  rule: IAutoMovieHeightRule | undefined;

  /**
   * The first bake pitch in metres the relief alone needs; infinite for an
   * analytic rule.
   */
  pitch: number;

  /**
   * The base height in world metres at a world plan point.
   */
  sample: (point: ITerrainGradePoint) => number;

  /**
   * What the author can change when the bake's sample budget refuses this
   * relief.
   */
  advice?: string;
}
