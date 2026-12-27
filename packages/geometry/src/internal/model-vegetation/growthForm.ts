import type { IAutoMovieVector2 } from "@automovie/interface";

import { meshOf } from "../mesh-building/meshOf";
import type { IModelForm } from "../model-form/IModelForm";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IGrowthEnvelope } from "./IGrowthEnvelope";
import type { IGrowthRule } from "./IGrowthRule";
import { fitGrowth } from "./fitGrowth";
import { growthPlan } from "./growthPlan";
import { growthTwigs } from "./growthTwigs";
import { holdGrowthSize } from "./holdGrowthSize";
import { plantForm } from "./plantForm";

/**
 * Draw every limb of a growth round, as one skin from its base to its end.
 *
 * @param tell Hears what of the rule the growth cannot keep. Without it that throws.
 * @param envelope What the growth is trimmed to.
 */
export function growthForm(
  rule: IGrowthRule,
  tell: (field: string, reason: string) => void = (_field, reason) => {
  throw new RangeError(reason);
},
  envelope?: IGrowthEnvelope,
): IModelForm {
  // A section has a ring of three sides and its seam, or runs out to a point.
  growthPlan(rule, { vertices: 4, indices: 9 });
  const grown: fitGrowth.IFitted = fitGrowth(rule, tell, envelope);
  if (!grown.wood.length)
    throw new RangeError("No limb of the growth is left at its age and in its form");
  let vertices: number = 0;
  let corners: number = 0;
  for (const limb of grown.wood) {
    const sides: number = grown.ring(limb).length;
    const pointed: boolean = !limb.rows.at(-1)!.radius;
    vertices +=
      (limb.rows.length -
      1) * (sides +
      1) + (pointed ? 1 : sides + 1);
    corners += sides * (6 * (limb.rows.length - 1) - (pointed ? 3 : 0));
  }
  holdGrowthSize(vertices, corners);
  const positions: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  const seams: number[][] = [];
  for (const limb of grown.wood) {
    const directions: readonly IAutoMovieVector2[] = grown.ring(limb);
    const n: number = directions.length;
    let previous: number = 0;
    for (const [i, { translation, rotation, radius }] of limb.rows.entries()) {
      const first: number = positions.length / 3;
      if (radius) seams.push([first, first + n]);
      const centre = grown.metres(translation);
      const r: number = radius * grown.thickness;
      for (let j: number = 0; j <= (radius ? n : 0); ++j) {
        const d: IAutoMovieVector2 = directions[j % n]!;
        const offset = rotateVector(rotation, { x: d.x * r, y: 0, z: d.y * r });
        positions.push(
          offset.x + centre.x,
          offset.y + centre.y,
          offset.z + centre.z,
        );
        uvs.push(j / n, i / (limb.rows.length - 1));
      }
      if (i) for (let j: number = 0; j < n; ++j) {
        const base: number = previous + j;
        const top: number = radius ? first + j : first;
        indices.push(base, top, base + 1);
        if (radius) indices.push(base + 1, top, top + 1);
      }
      previous = first;
    }
  }
  return {
    ...plantForm(meshOf(positions, indices, uvs, seams)),
    twigs: growthTwigs(grown),
  };
}
