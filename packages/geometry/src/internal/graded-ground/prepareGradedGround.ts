import type { IAutoMovieHeightRule } from "@automovie/interface";

import { collisionIndex } from "../environment-runtime/collisionIndex";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import type { IGradedGround } from "./IGradedGround";
import type { IGroundBed } from "./IGroundBed";
import type { IGroundRelief } from "./IGroundRelief";
import type { IGroundSlope } from "./IGroundSlope";
import { prepareGroundBed } from "./prepareGroundBed";
import { prepareGroundRelief } from "./prepareGroundRelief";
import { shapedRelief } from "./shapedRelief";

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
  const lines = [
    ...(rule.relief.kind === "shaped" ? rule.relief.lines ?? [] : []),
    ...(rule.borderBlends ?? []),
  ];
  const border = rule.borderBlends?.length ? shapedRelief.prepare({
    kind: "shaped",
    base: { kind: "plane", slopeX: 0, slopeZ: 0, originHeight: 0 },
    order: "noise-then-shapes",
    lines: rule.borderBlends,
  }, null) : undefined;
  // Include the sampled relief in the range at query time. This also
  // covers queries outside the parcel and arbitrarily long shallow grades.
  let min = Infinity;
  let max = -Infinity;
  let rate = Infinity;
  const near = beds.length < 2 ? undefined : collisionIndex(beds.map((bed) => {
    const { x, z, radius, lowest, highest } = bed.reach;
    min = Math.min(min, lowest);
    max = Math.max(max, highest);
    rate = Math.min(rate, bed.cut.rate, bed.fill.rate);
    const span = radius + bed.margin + placeWeldDistance([{ x, z }, { x: radius, z: bed.margin }]);
    return { bed, bounds: {
      min: { x: x - span, y: 0, z: z - span }, max: { x: x + span, y: 0, z: z + span },
    } };
  }));
  return {
    extent: rule.extent,
    tolerance: rule.tolerance,
    relief,
    beds,
    ...(lines.length ? { lines } : {}),
    ...(border ? { borderError: border.borderError } : {}),
    at: (x: number, z: number, own?: IGroundBed | null): IGroundSlope => {
      let held: IGroundBed | null = own ?? null;
      let ground: IGroundSlope = relief.at(x, z);
      let fill: IGroundSlope | null = null;
      const span = near ? (Math.max(max, ground.value) - Math.min(min, ground.value)) / rate : 0;
      const radius = span + placeWeldDistance([{ x, z }, { x: span, z: span }]);
      const candidates = near ? near({
        min: { x: x - radius, y: 0, z: z - radius }, max: { x: x + radius, y: 0, z: z + radius },
      }).map((row) => row.bed) : beds;
      for (const bed of candidates) {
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
      if (held) {
        const plane = held.plane(x, z);
        ground = { value: ground.value, x: plane.x, z: plane.z };
      }
      if (!border) return ground;
      const result = border.blend(x, z, ground);
      // A boundary is approached only from the interior of this parcel.
      if (result !== ground && result.across && result.sides) {
        const { extent } = rule;
        const { x: u, z: v } = extent.along ?? { x: 1, z: 0 };
        const dx = extent.x - x + (extent.width * u - extent.depth * v) / 2;
        const dz = extent.z - z + (extent.width * v + extent.depth * u) / 2;
        const side = dx * result.across.x + dz * result.across.z > 0 ? 1 : 0;
        return { value: result.value, ...result.sides[side]! };
      }
      return result;
    },
  };
}
