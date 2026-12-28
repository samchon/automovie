import type { IAutoMovieHeightRule } from "@automovie/interface";

import type { IGradedGround } from "./IGradedGround";
import type { IGroundBed } from "./IGroundBed";
import type { IGroundRelief } from "./IGroundRelief";
import type { IGroundSlope } from "./IGroundSlope";
import { prepareGroundBed } from "./prepareGroundBed";
import { prepareGroundRelief } from "./prepareGroundRelief";

/**
 * Prepare a relief cut and filled around its beds.
 *
 * The lowest cut holds where it lies under the relief and the highest fill where
 * it lies over it, as `earthworking` and `series` of r.earthworks `a8662df`
 * (`r.earthworks.py`) combine their cells. Where no bed moves another, no fill
 * lies over a cut, by the triangle inequality of the distances to both beds, so
 * the two never meet and their order is free. `terrainGrades` tells of beds that do. The
 * result never climbs faster than the relief or the steepest verge, so it has no
 * step.
 *
 * @reference [r.earthworks](https://github.com/baharmon/r.earthworks): how cut and fill
 * are combined, its principle alone
 */
export function prepareGradedGround(
  rule: IAutoMovieHeightRule.IGraded,
): IGradedGround {
  const relief: IGroundRelief = prepareGroundRelief(rule.relief);
  const beds: readonly IGroundBed[] = rule.beds.map(prepareGroundBed);
  return {
    extent: rule.extent,
    tolerance: rule.tolerance,
    relief,
    beds,
    at: (x: number, z: number, own?: IGroundBed | null): IGroundSlope => {
      let held: IGroundBed | null = own ?? null;
      let ground: IGroundSlope = relief.at(x, z);
      let fill: IGroundSlope | null = null;
      for (const bed of beds) {
        let cut: IGroundSlope;
        let raised: IGroundSlope;
        if (bed.sample !== undefined) {
          const sampled = bed.sample(x, z, own === null);
          if (own === undefined && held === null && sampled.inside)
            held = bed;
          cut = sampled.cut;
          raised = sampled.fill;
        } else {
          if (own === undefined && held === null && bed.distance(x, z) === 0)
            held = bed;
          cut = bed.cut.at(x, z, own === null);
          raised = bed.fill.at(x, z, own === null);
        }
        if (cut.value < ground.value) ground = cut;
        if (fill === null || raised.value > fill.value) fill = raised;
      }
      if (fill !== null && fill.value > ground.value) ground = fill;
      if (held === null) return ground;
      const { x: climbX, z: climbZ }: IGroundSlope = held.plane(x, z);
      return { value: ground.value, x: climbX, z: climbZ };
    },
  };
}
