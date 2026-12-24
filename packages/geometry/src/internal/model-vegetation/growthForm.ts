import type {
  IAutoMovieModelShapePattern,
} from "@automovie/interface";

import { meshOf } from "../mesh-building/meshOf";
import type { IModelForm } from "../model-form/IModelForm";
import { radialDirections } from "../model-form/radialDirections";
import { growthLevels } from "../model-pattern/growthLevels";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IGrowthRule } from "./IGrowthRule";
import { fitGrowth } from "./fitGrowth";
import { growthPlan } from "./growthPlan";
import { growthSides } from "./growthSides";
import { plantForm } from "./plantForm";

/**
 * Draw every limb of a growth round, as one skin from its base to its end.
 *
 * @param tell Hears of a width that the growth cannot keep. Without it the width throws.
 */
export function growthForm(
  { levels, ...growth }: IAutoMovieModelShapePattern.IRound,
  tell: (field: string, reason: string) => void = (_field, reason) => {
  throw new RangeError(reason);
},
): IModelForm {
  const rule: IGrowthRule = { ...growth, levels: growthLevels(levels) };
  const sides: readonly number[] = growthSides(rule);
  growthPlan(rule, sides);
  const { wood, scale, thickness, metres, place } = fitGrowth(rule, sides, tell);
  const rings = sides.map((count) => radialDirections(count));
  const positions: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  const seams: number[][] = [];
  for (const { level, rows } of wood) {
    const directions = rings[level]!;
    const n = directions.length;
    let previous: number = 0;
    for (const [i, { translation, rotation, radius }] of rows.entries()) {
      const first = positions.length / 3;
      if (radius) seams.push([first, first + n]);
      const centre = metres(translation);
      const r = radius * thickness;
      for (let j = 0; j <= (radius ? n : 0); ++j) {
        const d = directions[j % n]!;
        const offset = rotateVector(rotation, { x: d.x * r, y: 0, z: d.y * r });
        positions.push(offset.x + centre.x, offset.y + centre.y, offset.z + centre.z);
        uvs.push(j / n, i / (rows.length - 1));
      }
      if (i) for (let j = 0; j < n; ++j) {
        const base = previous + j;
        const top = radius ? first + j : first;
        indices.push(base, top, base + 1);
        if (radius) indices.push(base + 1, top, top + 1);
      }
      previous = first;
    }
  }
  return {
    ...plantForm(meshOf(positions, indices, uvs, seams)),
    twigs: {
      branches: wood
        .filter(({ level }) => level === rule.levels.length - 1)
        .map(({ rows }) => rows.map(place)),
      scale,
    },
  };
}
